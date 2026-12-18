import { EVENT_TYPES } from "../constants"
import type { MatchDetail } from "../types/match"
import { isVolleyMatch } from "./match-card"
import { eventSentence, minuteLabel } from "./match-console"
import { halfName } from "./match-story"
import { isCorrectable } from "./match-timeline"

export type EventListRow = {
  id: string
  eventType: string
  minute: string
  sentence: string
  team: string | null
  correctable: boolean
}

export type EventGroup = { key: string; label: string; rows: EventListRow[] }

/** Lances agrupados por tempo (ou set, no vôlei), do mais novo para o mais antigo dentro de cada grupo. */
export function eventGroups(match: MatchDetail): EventGroup[] {
  const volley = isVolleyMatch(match)
  const teams = new Map([match.team1, match.team2].flatMap((t) => (t ? [[t.team_id, t.name] as const] : [])))
  const players = new Map([...match.team1_players, ...match.team2_players].map((p) => [p.user_id, p.name]))
  const groups: EventGroup[] = []
  let number = 1
  let periodEnded = false

  const current = () => {
    const key = String(number)
    let group = groups.find((g) => g.key === key)
    if (!group) {
      group = { key, label: volley ? `${number}º set` : halfName(number, match.modality_configuration?.num_periods), rows: [] }
      groups.push(group)
    }
    return group
  }

  for (const e of match.timeline) {
    const type = EVENT_TYPES[e.event_type]
    if (!type) continue
    if (!volley && e.event_type === "PERIOD_START" && periodEnded) {
      number++
      periodEnded = false
    }
    if (e.event_type === "PERIOD_END") periodEnded = true
    const team = (e.team_id && teams.get(e.team_id)) || null
    const player = (e.player_id && players.get(e.player_id)) || null
    current().rows.push({
      id: e.event_id,
      eventType: e.event_type,
      minute: volley ? "" : minuteLabel(e.clock_seconds),
      sentence: eventSentence({ eventType: e.event_type, label: type.label, player, team: null }),
      team,
      correctable: isCorrectable(e),
    })
    if (volley && e.event_type === "SET_END") number++
  }
  for (const group of groups) group.rows.reverse()
  return groups.filter((g) => g.rows.length > 0)
}
