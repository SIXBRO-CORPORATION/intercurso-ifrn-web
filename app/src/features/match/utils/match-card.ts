import { format, isValid, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { Modality } from "@/features/modality"
import type { Match, MatchDetail } from "../types/match"

const dateOnly = /^\d{4}-\d{2}-\d{2}$/

export function periodLabel(period: number | null) {
  return period ? `${period}º período` : null
}

/** "Futsal, Grupo A": modalidade e fase, sem os códigos da API. */
export function matchTitle(match: Pick<Match, "modality_name" | "group_name" | "match_category" | "match_type">) {
  return [match.modality_name, match.group_name ?? roundLabel(match) ?? stageLabel(match)].filter(Boolean).join(", ")
}

const ROUND_LABELS: Record<string, string> = {
  SEMIFINAL: "Semifinal",
  FINAL: "Final",
  THIRD_PLACE: "Disputa de 3º lugar",
}

const STAGE_LABELS: Record<string, string> = {
  GROUP: "Fase de grupos",
  KNOCKOUT: "Mata-mata",
}

export function roundLabel(match: Pick<Match, "match_type">) {
  return (match.match_type && ROUND_LABELS[match.match_type]) || null
}

export function stageLabel(match: Pick<Match, "group_name" | "match_category">) {
  return match.group_name ?? ((match.match_category && STAGE_LABELS[match.match_category]) || null)
}

/** "Futsal, Grupo A, Quadra 1": o título com o local, quando há. */
export function matchTitleWithLocation(match: Parameters<typeof matchTitle>[0] & Pick<Match, "location">) {
  return [matchTitle(match), match.location].filter(Boolean).join(", ")
}

export function formatScheduledSlot(iso: string | null) {
  if (!iso) return null
  const date = parseISO(iso)
  if (!isValid(date)) return null
  return {
    date: format(date, "dd/MM", { locale: ptBR }),
    time: dateOnly.test(iso) ? null : format(date, "HH:mm"),
  }
}

export function teamsLabel(match: Pick<Match, "team1" | "team2">) {
  return `${match.team1?.name ?? "A definir"} x ${match.team2?.name ?? "A definir"}`
}

export function isVolleyMatch(match: Pick<Match, "team1">) {
  return match.team1?.sets_won != null
}

export function scoreActionLabel(match: Pick<MatchDetail, "team1" | "modality_configuration">) {
  return isVolleyMatch(match) || match.modality_configuration?.score_type === "POINTS" ? "Ponto" : "Gol"
}

export function formatClock(seconds: number | null) {
  const total = Math.max(0, Math.floor(seconds ?? 0))
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

export function formatClockWithExtra(seconds: number | null, limit: number | null) {
  const total = Math.max(0, Math.floor(seconds ?? 0))
  if (limit == null || total <= limit) return { main: formatClock(total), extra: null }
  return { main: formatClock(limit), extra: formatClock(total - limit) }
}

type ClockRule = Pick<Modality, "score_type" | "period_durations_minutes" | "num_periods" | "overtime_duration_minutes">

export function clockLimit(modality: ClockRule | undefined, period: number | null) {
  if (!modality?.period_durations_minutes || modality.score_type === "SETS") return null
  const played = Math.max(1, period ?? 1)
  const { num_periods: total, overtime_duration_minutes: overtime } = modality
  const extra = total && overtime ? Math.max(0, played - total) : 0
  return ((played - extra) * modality.period_durations_minutes + extra * (overtime ?? 0)) * 60
}

export function matchClockLimit({ modality_configuration: config, current_period }: Pick<MatchDetail, "modality_configuration" | "current_period">) {
  if (!config) return null
  return clockLimit({ ...config, period_durations_minutes: config.period_duration_minutes }, current_period)
}
