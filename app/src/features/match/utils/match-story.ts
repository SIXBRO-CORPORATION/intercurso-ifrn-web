import { EVENT_TYPES } from "../constants"
import type { MatchDetail } from "../types/match"
import { isVolleyMatch } from "./match-card"

type Side = "home" | "away"
export type Score = [number, number]

export type StoryEvent = {
  kind: "event"
  id: string
  type: string
  side: Side
  /** Segundos corridos de jogo; nulo no vôlei, que não tem relógio. */
  clock: number | null
  period: number
  player: string | null
  team: string
  label: string
}
export type StoryMarker = { kind: "marker"; id: string; label: string }
export type StoryPeriod = { number: number; start: number; score: Score; closed: boolean }

const SCORING = new Set(["GOAL", "POINT"])

/** "2º tempo" quando o jogo tem dois; "2º período" nos demais. */
export function periodName(period: number, total: number | null | undefined) {
  if (total && period > total) return `${period - total}ª prorrogação`
  return `${period}º ${total === 2 ? "tempo" : "período"}`
}

/** Como a mesa chama o período: "2º tempo" e, além do regulamento, "1ª prorrogação". */
export function halfName(period: number, total: number | null | undefined) {
  return total && period > total ? periodName(period, total) : `${period}º tempo`
}

export const scoreLabel = ([a, b]: Score) => `${a} x ${b}`

/**
 * Linha do jogo em ordem cronológica, com o placar a cada lance.
 * O placar parcial sai da soma dos eventos; se não bater com o oficial, os lances ficam sem ele.
 */
export function matchStory(match: MatchDetail) {
  const volley = isVolleyMatch(match)
  const total = match.modality_configuration?.num_periods
  const players = new Map([...match.team1_players, ...match.team2_players].map((p) => [p.user_id, p.name]))
  const timeline = [...match.timeline].sort((a, b) => (Date.parse(a.created_at ?? "") || 0) - (Date.parse(b.created_at ?? "") || 0))

  const score: Score = [0, 0]
  const sets: Score[] = []
  const periods: StoryPeriod[] = [{ number: 1, start: 0, score: [0, 0], closed: false }]
  const rows: (StoryMarker | (StoryEvent & { score: Score | null }))[] = []
  const marker = (id: string, label: string) => rows.push({ kind: "marker", id, label })

  for (const event of timeline) {
    const { event_id: id, event_type: type } = event
    const period = periods[periods.length - 1]
    if (type === "MATCH_STARTED") marker(id, "Início do jogo")
    else if (type === "MATCH_END") marker(id, "Fim de jogo")
    else if (type === "PERIOD_END") {
      period.closed = true
      const last = total ? period.number >= total : false
      marker(id, `${last ? `Fim ${total && period.number > total ? "da" : "do"} ${periodName(period.number, total)}` : "Intervalo"}, ${scoreLabel(score)}`)
    } else if (type === "PERIOD_START") {
      // O primeiro período já é aberto pelo início do jogo.
      if (!period.closed) continue
      periods.push({ number: period.number + 1, start: event.clock_seconds, score: [0, 0], closed: false })
      marker(id, periodName(period.number + 1, total))
    } else if (type === "SET_END") {
      const set = match.sets.find((s) => s.set_number === sets.length + 1)
      sets.push([...score])
      marker(id, `${sets.length}º set${set ? `, ${scoreLabel([set.team1_points, set.team2_points])}` : ""}`)
      score.fill(0)
    } else {
      const side: Side | null = !event.team_id ? null : event.team_id === match.team1?.team_id ? "home" : event.team_id === match.team2?.team_id ? "away" : null
      const team = side === "home" ? match.team1 : match.team2
      if (!side || !team || !EVENT_TYPES[type]) continue
      const scored = SCORING.has(type)
      if (scored) {
        const index = side === "home" ? 0 : 1
        score[index]++
        period.score[index]++
      }
      rows.push({
        kind: "event",
        id,
        type,
        side,
        clock: volley ? null : event.clock_seconds,
        period: period.number,
        player: (event.player_id && players.get(event.player_id)) || null,
        team: team.name,
        label: EVENT_TYPES[type].label,
        score: scored ? [...score] : null,
      })
    }
  }

  const matches = (a: Score, b: Score) => a[0] === b[0] && a[1] === b[1]
  const official: Score = [match.team1?.score ?? 0, match.team2?.score ?? 0]
  const reliable = volley
    ? match.sets.every((s, i) => !!sets[i] && matches(sets[i], [s.team1_points, s.team2_points])) && (match.status === "FINISHED" || matches(score, official))
    : matches(score, official)
  const story = rows.map((row) => (row.kind === "marker" ? row : { ...row, label: reliable && row.score ? `${row.label}, ${scoreLabel(row.score)}` : row.label }))
  if (volley && match.status === "IN_PROGRESS") story.push({ kind: "marker", id: "current-set", label: `${match.sets.length + 1}º set` })

  return { story, periods, reliable }
}

/** Fração (0 a 1) percorrida de um período, para posicionar lances e progresso na linha do jogo. */
export function periodFraction(clock: number, start: number, minutes: number) {
  return Math.min(1, Math.max(0, (clock - start) / (minutes * 60)))
}
