import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { Season, SeasonDetail } from "../schemas/season-schema"

const toDate = (value: string | null | undefined) => {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date : null
}

/** "1 dez" */
export function shortDate(value: string | null | undefined) {
  const date = toDate(value)
  return date ? format(date, "d MMM", { locale: ptBR }).replace(".", "") : null
}

/** "seg, 1 dez, 08:00" */
export function shortDateTime(value: string | null | undefined) {
  const date = toDate(value)
  if (!date) return null
  // As três primeiras letras do dia por extenso: seg, ter, qua, qui, sex, sáb, dom.
  const weekday = format(date, "EEEE", { locale: ptBR }).slice(0, 3)
  return `${weekday}, ${shortDate(value)}, ${format(date, "HH:mm")}`
}

/** "1 a 12 dez"; com meses diferentes, "28 nov a 12 dez". */
export function periodLabel(startValue: string, endValue: string) {
  const start = toDate(startValue)
  const end = toDate(endValue)
  if (!start || !end) return null
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
  return `${sameMonth ? start.getDate() : shortDate(startValue)} a ${shortDate(endValue)}`
}

export type PhaseState = "done" | "current" | "next"
export type SeasonPhase = { status: Season["status"]; label: string; detail: string | null; state: PhaseState }

const PHASES = [
  ["DRAFT", "Rascunho"],
  ["REGISTRATION_OPEN", "Inscrições abertas"],
  ["REGISTRATION_CLOSED", "Inscrições fechadas"],
  ["IN_PROGRESS", "Em andamento"],
  ["FINISHED", "Encerrada"],
] as const satisfies readonly (readonly [Season["status"], string])[]

function phaseDetail(status: Season["status"], season: Pick<Season, "registration_start_date" | "registration_end_date">) {
  const start = shortDate(season.registration_start_date)
  const end = shortDate(season.registration_end_date)
  const { registration_start_date: from, registration_end_date: to } = season
  if (status === "REGISTRATION_OPEN") return (from && to && periodLabel(from, to)) || start || end
  if (status === "REGISTRATION_CLOSED") return end ? `desde ${end}` : null
  return null
}

/** As cinco fases da temporada, com a atual marcada; encerrada conta como todas feitas. */
export function getSeasonPhases(season: Pick<Season, "status" | "registration_start_date" | "registration_end_date">): SeasonPhase[] {
  const current = PHASES.findIndex(([status]) => status === season.status)
  return PHASES.map(([status, label], index) => ({
    status,
    label,
    detail: phaseDetail(status, season),
    state: index < current || season.status === "FINISHED" ? "done" : index === current ? "current" : "next",
  }))
}

const plural = (count: number, singular: string, pluralForm: string) => `${count} ${count === 1 ? singular : pluralForm}`

/** Equipes em análise (enviadas, não aprovadas) e em rascunho (criadas, não enviadas). */
export function getTeamCounts(season: Pick<SeasonDetail, "total_teams_created" | "total_teams_submitted" | "total_teams_approved">) {
  return {
    approved: season.total_teams_approved,
    inReview: Math.max(0, season.total_teams_submitted - season.total_teams_approved),
    drafts: Math.max(0, season.total_teams_created - season.total_teams_submitted),
  }
}

export function getTeamsSummary(season: Pick<SeasonDetail, "status" | "total_teams_created" | "total_teams_submitted" | "total_teams_approved">) {
  const { approved, inReview, drafts } = getTeamCounts(season)
  if (season.status === "REGISTRATION_OPEN") return `${inReview} em análise e ${drafts} ainda em rascunho.`
  return `${plural(approved, "aprovada", "aprovadas")}, ${inReview} em análise, ${drafts} ${drafts === 1 ? "ficou" : "ficaram"} em rascunho.`
}

/** Linha abaixo do nome da temporada. */
export function getSeasonSubtitle(season: Pick<Season, "status" | "year" | "registration_end_date">, modalities: number) {
  const base = `${season.year}, ${plural(modalities, "modalidade", "modalidades")}.`
  const end = shortDateTime(season.registration_end_date)
  if (season.status === "DRAFT") return `${base} Só os monitores veem o rascunho.`
  if (season.status === "REGISTRATION_OPEN" && end) return `${base} Fecham sozinhas em ${end}.`
  if (season.status === "REGISTRATION_CLOSED" && end) return `${base} Fechadas em ${end}.`
  return base
}

/** Dica abaixo das datas: o que ainda dá para mudar em cada fase. */
export const DATES_HINTS = {
  DRAFT: "Até a abertura, dá para mudar as duas datas.",
  REGISTRATION_OPEN: "Com as inscrições abertas, só a data de fechamento muda.",
  REGISTRATION_CLOSED: "Fechadas: as datas não mudam mais, só reabrindo.",
  IN_PROGRESS: "Com a temporada em andamento, as datas não mudam mais.",
  FINISHED: "Temporada encerrada: as datas não mudam mais.",
} as const satisfies Record<Season["status"], string>

/** Nome do arquivo a partir da URL do regulamento. */
export function documentName(url: string) {
  const last = url.split("?")[0].split("/").filter(Boolean).pop()
  try {
    return last ? decodeURIComponent(last) : "Regulamento"
  } catch {
    return last ?? "Regulamento"
  }
}
