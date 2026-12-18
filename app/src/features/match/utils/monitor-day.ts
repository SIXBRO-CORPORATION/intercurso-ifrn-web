import type { Match, MatchStatus } from "../types/match"

export type MonitorDay = {
  /** Em andamento: pedem atenção primeiro. */
  live: Match[]
  /** Primeira partida agendada, em destaque. */
  next: Match | null
  /** Demais agendadas, por horário. */
  later: Match[]
  finished: Match[]
}

const byTime = (a: Match, b: Match) => (a.scheduled_date ?? "\uffff").localeCompare(b.scheduled_date ?? "\uffff")

/** Organiza o dia como o painel do monitor: ao vivo, a seguir, depois e encerradas. */
export function groupMonitorDay(matches: Match[], status: MatchStatus | "" = ""): MonitorDay {
  const visible = status ? matches.filter((match) => match.status === status) : matches
  const scheduled = visible.filter((match) => match.status === "SCHEDULED").sort(byTime)
  return {
    live: visible.filter((match) => match.status === "IN_PROGRESS").sort(byTime),
    next: scheduled[0] ?? null,
    later: scheduled.slice(1),
    finished: visible.filter((match) => match.status === "FINISHED").sort(byTime),
  }
}

/** "3 partidas", "1 partida", "Nenhuma partida". */
export function matchCountLabel(count: number) {
  if (count === 0) return "Nenhuma partida"
  return `${count} ${count === 1 ? "partida" : "partidas"}`
}
