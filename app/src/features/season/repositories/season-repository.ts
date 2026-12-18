import { isAxiosError } from "axios"
import { ACTIVE_SEASON_API, MATCH_API, SEASON_API } from "@/core/config/endpoints"
import { api, UPLOAD_TIMEOUT_MS } from "@/lib/axios"
import {
  activeSeasonSchema,
  createdSeasonResponseSchema,
  type CreateSeasonForm,
  finishedSeasonResponseSchema,
  matchTotalResponseSchema,
  seasonDetailResponseSchema,
  seasonListSchema,
  seasonStatusResponseSchema,
} from "../schemas/season-schema"

export async function getActiveSeason(signal: AbortSignal) {
  try {
    const { data } = await api.get(ACTIVE_SEASON_API, { signal })
    return activeSeasonSchema.parse(data).data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

export async function listSeasons(signal: AbortSignal) {
  const { data } = await api.get(SEASON_API, { signal })
  return seasonListSchema.parse(data).data ?? []
}

export async function getSeason(id: string, signal: AbortSignal) {
  const { data } = await api.get(`${SEASON_API}${encodeURIComponent(id)}`, { signal })
  return seasonDetailResponseSchema.parse(data).data
}

// datetime-local é horário local sem fuso; o backend compara com UTC, então enviamos ISO com fuso.
const toIso = (value: string) => new Date(value).toISOString()

export async function createSeason(form: CreateSeasonForm & { rules_document?: File | null }) {
  const body = new FormData()
  body.append("name", form.name)
  body.append("year", String(form.year))
  for (const id of form.modality_ids) body.append("modality_ids", id)
  body.append("open_immediately", String(form.open_immediately))
  if (!form.open_immediately) body.append("registration_start_date", toIso(form.registration_start_date))
  body.append("registration_end_date", toIso(form.registration_end_date))
  if (form.rules_document) body.append("rules_document", form.rules_document)
  const { data } = await api.post(SEASON_API, body, { timeout: UPLOAD_TIMEOUT_MS })
  return createdSeasonResponseSchema.parse(data).data
}

export async function finishSeason(id: string, confirmationName: string) {
  const { data } = await api.post(`${SEASON_API}${encodeURIComponent(id)}/finish`, { confirmation_name: confirmationName })
  return finishedSeasonResponseSchema.parse(data).data
}

export type EditSeasonDatesInput = { registration_start_date?: string; registration_end_date?: string; reason?: string }

// Só vai o que foi preenchido: o backend exige ao menos uma data e mantém a outra como está.
export async function editSeasonDates(id: string, input: EditSeasonDatesInput) {
  const reason = input.reason?.trim()
  const body = {
    ...(input.registration_start_date && { new_registration_start_date: toIso(input.registration_start_date) }),
    ...(input.registration_end_date && { new_registration_end_date: toIso(input.registration_end_date) }),
    ...(reason && { reason }),
  }
  const { data } = await api.patch(`${SEASON_API}${encodeURIComponent(id)}/dates`, body)
  return seasonStatusResponseSchema.parse(data).data
}

export async function closeSeasonRegistration(id: string) {
  const { data } = await api.post(`${SEASON_API}${encodeURIComponent(id)}/close-registration`)
  return seasonStatusResponseSchema.parse(data).data
}

export async function reopenSeasonRegistration(id: string, registrationEndDate: string) {
  const { data } = await api.post(`${SEASON_API}${encodeURIComponent(id)}/reopen-registration`, {
    new_registration_end_date: toIso(registrationEndDate),
  })
  return seasonStatusResponseSchema.parse(data).data
}

// size=1: só o `total` importa. Uma consulta por status, em paralelo.
export async function countPendingMatches(seasonId: string, signal: AbortSignal) {
  const totals = await Promise.all(
    (["SCHEDULED", "IN_PROGRESS"] as const).map(async (status) => {
      const params = new URLSearchParams({ season_id: seasonId, status, size: "1" })
      const { data } = await api.get(MATCH_API, { params, signal })
      return matchTotalResponseSchema.parse(data).data.total
    }),
  )
  return totals[0] + totals[1]
}
