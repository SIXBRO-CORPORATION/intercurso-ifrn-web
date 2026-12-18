import type { MatchDetail } from "../types/match"
import { EVENT_TYPES } from "../constants"

const NOUN: Record<string, string> = {
  GOAL: "gol",
  POINT: "ponto",
  CARD_YELLOW: "amarelo",
  CARD_RED: "vermelho",
  EXPULSION: "expulsão",
  PENALTY_GOAL: "pênalti",
  PENALTY_MISS: "pênalti",
  SET_END: "fim do set",
}

/** Substantivo e atleta de um lance, para títulos como "Apagar gol de Renata". */
export function eventRow(match: MatchDetail, eventId: string) {
  const event = match.timeline.find((e) => e.event_id === eventId)
  if (!event) return null
  const player = [...match.team1_players, ...match.team2_players].find((p) => p.user_id === event.player_id)
  const team = [match.team1, match.team2].find((t) => t?.team_id === event.team_id)
  return {
    event,
    noun: NOUN[event.event_type] ?? (EVENT_TYPES[event.event_type]?.label.toLowerCase() ?? "lance"),
    who: player?.name.split(/\s+/)[0] ?? null,
    fullName: player?.name ?? null,
    team: team?.name ?? null,
  }
}
