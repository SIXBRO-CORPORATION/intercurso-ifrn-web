import { BRACKET_API } from "@/core/config/endpoints"
import { api } from "@/lib/axios"
import {
  bracketCreatedResponseSchema,
  bracketDetailResponseSchema,
  bracketMatchDeletedResponseSchema,
  bracketMatchUpdatedResponseSchema,
  bracketListResponseSchema,
  bracketMatchListResponseSchema,
  bracketPreviewResponseSchema,
  type BracketFormat,
} from "../schemas/bracket-schema"

export async function listBrackets(seasonId: string, signal: AbortSignal) {
  const { data } = await api.get(`${BRACKET_API}season/${encodeURIComponent(seasonId)}`, { signal })
  return bracketListResponseSchema.parse(data).data ?? []
}

export async function getBracket(id: string, signal: AbortSignal) {
  const { data } = await api.get(`${BRACKET_API}${encodeURIComponent(id)}`, { signal })
  return bracketDetailResponseSchema.parse(data).data
}

export async function listBracketMatches(id: string, signal: AbortSignal) {
  const { data } = await api.get(`${BRACKET_API}${encodeURIComponent(id)}/matches`, { signal })
  return bracketMatchListResponseSchema.parse(data).data
}

export async function previewBracket({ modalityId, format }: { modalityId: string; format: BracketFormat }, signal: AbortSignal) {
  const { data } = await api.get(`${BRACKET_API}preview`, { params: { modality_id: modalityId, format }, signal })
  return bracketPreviewResponseSchema.parse(data).data
}

export async function createBracket({ modalityId, format, configuration }: { modalityId: string; format: BracketFormat; configuration?: Record<string, unknown> }) {
  const { data } = await api.post(BRACKET_API, { modality_id: modalityId, format, configuration })
  return bracketCreatedResponseSchema.parse(data).data
}

// Re-sorteio e sorteio do mata-mata respondem no mesmo formato da criação.
export async function resortBracket(id: string) {
  const { data } = await api.post(`${BRACKET_API}${encodeURIComponent(id)}/resort`)
  return bracketCreatedResponseSchema.parse(data).data
}

export async function drawKnockoutStage(id: string) {
  const { data } = await api.post(`${BRACKET_API}${encodeURIComponent(id)}/knockout-draw`)
  return bracketCreatedResponseSchema.parse(data).data
}

// Campo omitido não muda; `location: ""` apaga o local. Data e equipes não podem ser apagadas.
export async function updateBracketMatch({ matchId, scheduledDate, team1Id, team2Id, location }: { matchId: string; scheduledDate?: string; team1Id?: string; team2Id?: string; location?: string }) {
  const { data } = await api.patch(`${BRACKET_API}match/${encodeURIComponent(matchId)}`, { scheduled_date: scheduledDate, team1_id: team1Id, team2_id: team2Id, location })
  return bracketMatchUpdatedResponseSchema.parse(data).data
}

export async function deleteBracketMatch(matchId: string) {
  const { data } = await api.delete(`${BRACKET_API}match/${encodeURIComponent(matchId)}`)
  return bracketMatchDeletedResponseSchema.parse(data).data
}
