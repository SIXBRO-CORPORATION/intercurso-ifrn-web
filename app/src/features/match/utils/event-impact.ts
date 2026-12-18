import type { MatchDetail } from "../types/match"
import { isVolleyMatch } from "./match-card"
import { isSetWon, setTarget } from "./match-sets"
import { isCorrectable } from "./match-timeline"

type Event = MatchDetail["timeline"][number]

const SCORING = new Set(["GOAL", "POINT"])
const PENALTY = new Set(["PENALTY_GOAL", "PENALTY_MISS"])
const CARDS = new Set(["CARD_YELLOW", "CARD_RED"])

/** Evento que sai junto: o 2º amarelo e o vermelho levam a expulsão; apagar a expulsão leva o cartão. */
export function linkedEvents(timeline: MatchDetail["timeline"], target: Event): Event[] {
  if (!target.player_id) return []
  const samePlayer = timeline.filter((e) => e.player_id === target.player_id)
  if (target.event_type === "EXPULSION") {
    const card = samePlayer.findLast((e) => CARDS.has(e.event_type) && e.clock_seconds <= target.clock_seconds)
    return card ? [card] : []
  }
  if (!CARDS.has(target.event_type)) return []
  const isRed = target.event_type === "CARD_RED"
  const yellows = samePlayer.filter((e) => e.event_type === "CARD_YELLOW")
  const secondYellow = yellows.length >= 2 && yellows.at(-1)?.event_id === target.event_id
  if (!isRed && !secondYellow) return []
  const expulsion = samePlayer.find((e) => e.event_type === "EXPULSION" && e.clock_seconds === target.clock_seconds)
  return expulsion ? [expulsion] : []
}


/** Placar e vencedora(o) antes e depois de apagar o lance, calculados na UI (o backend só responde depois). */
export type EventImpact =
  | { kind: "blocked"; event: Event }
  | {
      kind: "delete"
      event: Event
      linked: Event[]
      /** O que muda no placar: gols e pontos, pontos do set ou pênaltis. */
      scoring: null | { label: string; before: [number, number]; after: [number, number] }
      winner: { before: string | null; after: string | null; changes: boolean } | null
      setReopens: boolean
    }

function bump(score: [number, number], side: 0 | 1): [number, number] {
  const next: [number, number] = [...score]
  next[side] = Math.max(0, next[side] - 1)
  return next
}

function leader(teams: [string, string], score: [number, number]) {
  return score[0] === score[1] ? null : score[0] > score[1] ? teams[0] : teams[1]
}

export function eventImpact(match: MatchDetail, eventId: string): EventImpact | null {
  const event = match.timeline.find((e) => e.event_id === eventId)
  const { team1, team2 } = match
  if (!event || !team1 || !team2) return null
  if (!isCorrectable(event)) return { kind: "blocked", event }

  const linked = linkedEvents(match.timeline, event)
  const side: 0 | 1 | null = event.team_id === team1.team_id ? 0 : event.team_id === team2.team_id ? 1 : null
  const teams: [string, string] = [team1.name, team2.name]
  const finished = match.status === "FINISHED"
  const volley = isVolleyMatch(match)

  let scoring: Extract<EventImpact, { kind: "delete" }>["scoring"] = null
  let winnerBefore: string | null = null
  let winnerAfter: string | null = null
  let setReopens = false

  if (side != null && SCORING.has(event.event_type)) {
    if (volley) {
      const setNumber = match.timeline.slice(0, match.timeline.indexOf(event)).filter((e) => e.event_type === "SET_END").length + 1
      const closed = match.sets.find((s) => s.set_number === setNumber)
      const before: [number, number] = closed ? [closed.team1_points, closed.team2_points] : [team1.score, team2.score]
      const after = bump(before, side)
      scoring = { label: `${setNumber}º set`, before, after }
      setReopens = !!closed && !isSetWon(...after, setTarget(match, setNumber))
      winnerBefore = winnerBy(match)
      winnerAfter = winnerBefore
    } else {
      const before: [number, number] = [team1.score, team2.score]
      const after = bump(before, side)
      scoring = { label: "Placar", before, after }
      winnerBefore = leader(teams, before)
      winnerAfter = leader(teams, after)
    }
  } else if (side != null && event.event_type === "PENALTY_GOAL") {
    const before: [number, number] = [team1.penalty_score ?? 0, team2.penalty_score ?? 0]
    const after = bump(before, side)
    scoring = { label: "Pênaltis", before, after }
    winnerBefore = leader(teams, before)
    winnerAfter = leader(teams, after)
  } else if (PENALTY.has(event.event_type)) {
    winnerBefore = winnerAfter = leader(teams, [team1.penalty_score ?? 0, team2.penalty_score ?? 0])
  }

  const changes = winnerBefore !== winnerAfter
  return { kind: "delete", event, linked, scoring, setReopens, winner: finished ? { before: winnerBefore, after: winnerAfter, changes } : null }
}

function winnerBy({ team1, team2 }: Pick<MatchDetail, "team1" | "team2">) {
  if (!team1 || !team2) return null
  const a = team1.sets_won ?? 0
  const b = team2.sets_won ?? 0
  return a === b ? null : a > b ? team1.name : team2.name
}

