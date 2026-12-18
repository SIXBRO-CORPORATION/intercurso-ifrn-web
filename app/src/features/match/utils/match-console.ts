import type { MatchDetail } from "../types/match"
import { isVolleyMatch } from "./match-card"
import { hasShootout, isKnockoutTie } from "./match-penalties"
import { hasNextPeriod, isPeriodEnded, playerCards } from "./match-timeline"

export type ConsolePhase = "pre" | "live" | "break" | "shootout" | "finished"

/** Em que momento a mesa está: antes de começar, jogando, intervalo, pênaltis ou encerrada. */
export function consolePhase(match: MatchDetail): ConsolePhase {
  if (match.status === "SCHEDULED") return "pre"
  if (match.status === "FINISHED") return "finished"
  if (match.penalty_shootout_active) return "shootout"
  if (!isVolleyMatch(match) && isPeriodEnded(match.timeline) && (hasNextPeriod(match) || goesToOvertime(match))) return "break"
  return "live"
}

export const tiebreakMode = (match: MatchDetail) => match.modality_configuration?.tiebreak_mode ?? "PENALTIES"

/** Mata-mata empatado numa modalidade com prorrogação: ainda há período a jogar. */
const goesToOvertime = (match: MatchDetail) => tiebreakMode(match) === "OVERTIME" && isKnockoutTie(match)

/** Último período em andamento: "Fim do tempo" passa a ser o caminho para encerrar a partida. */
export function isLastPeriod(match: MatchDetail) {
  const total = match.modality_configuration?.num_periods
  return !total || (match.current_period ?? 1) >= total
}

/** Mata-mata empatado ao fim do último tempo: a mesa precisa decidir como desempatar. */
export function needsTieBreak(match: MatchDetail) {
  return !isVolleyMatch(match) && isLastPeriod(match) && isKnockoutTie(match) && !hasShootout(match)
}

export const minuteLabel = (clockSeconds: number) => `${String(Math.floor(clockSeconds / 60)).padStart(2, "0")}'`

const firstName = (name: string | null) => name?.split(/\s+/)[0] ?? null

const SENTENCE: Record<string, string> = {
  GOAL: "Gol de",
  POINT: "Ponto de",
  CARD_YELLOW: "Amarelo para",
  CARD_RED: "Vermelho para",
  EXPULSION: "Expulsão de",
  PENALTY_GOAL: "Pênalti convertido de",
  PENALTY_MISS: "Pênalti perdido de",
}

/** "Gol de Larissa (Química)", como nas listas da mesa. `full` usa o nome completo da atleta. */
export function eventSentence(row: { eventType: string; label: string; player: string | null; team: string | null }, full = false) {
  const prefix = SENTENCE[row.eventType]
  if (!prefix || !row.player) return row.team ? `${row.label} (${row.team})` : row.label
  const who = full ? row.player : firstName(row.player)
  return row.team ? `${prefix} ${who} (${row.team})` : `${prefix} ${who}`
}

export type RosterEntry = { id: string; name: string; yellow: number; expelled: boolean }

/** Elenco do time com o estado disciplinar de cada atleta, na ordem da API (o número de atalho é a posição). */
export function rosterWithCards(players: MatchDetail["team1_players"], timeline: MatchDetail["timeline"]): RosterEntry[] {
  const cards = playerCards(timeline)
  return players.map(({ user_id, name }) => ({ id: user_id, name, yellow: cards.get(user_id)?.yellow ?? 0, expelled: cards.get(user_id)?.expelled ?? false }))
}

export function teamCards(match: MatchDetail, teamId: string) {
  return match.timeline.filter((e) => e.team_id === teamId && e.event_type === "CARD_YELLOW").length
}
