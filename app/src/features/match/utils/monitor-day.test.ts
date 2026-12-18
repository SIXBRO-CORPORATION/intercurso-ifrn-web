import { describe, expect, it } from "vitest"
import type { Match } from "../types/match"
import { groupMonitorDay, matchCountLabel } from "./monitor-day"

const match = (id: string, status: Match["status"], scheduled_date: string | null): Match => ({
  match_id: id, bracket_id: null, modality_id: "m", modality_name: "Futsal", group_name: null, match_type: null, match_category: null,
  status, scheduled_date, team1: null, team2: null, winner_id: null, clock_seconds: null, clock_running: false, current_period: null, received_at: 0,
})

describe("groupMonitorDay", () => {
  const day = [
    match("c", "SCHEDULED", "2026-12-19T14:00:00"),
    match("a", "SCHEDULED", "2026-12-19T09:00:00"),
    match("z", "SCHEDULED", null),
    match("l", "IN_PROGRESS", "2026-12-19T08:00:00"),
    match("f", "FINISHED", "2026-12-19T07:00:00"),
    match("b", "SCHEDULED", "2026-12-19T11:00:00"),
  ]

  it("separa ao vivo, a seguir, depois e encerradas, por horário", () => {
    const grouped = groupMonitorDay(day)
    expect(grouped.live.map((m) => m.match_id)).toEqual(["l"])
    expect(grouped.next?.match_id).toBe("a")
    expect(grouped.later.map((m) => m.match_id)).toEqual(["b", "c", "z"])
    expect(grouped.finished.map((m) => m.match_id)).toEqual(["f"])
  })

  it("respeita o filtro de status", () => {
    const grouped = groupMonitorDay(day, "FINISHED")
    expect(grouped.live).toEqual([])
    expect(grouped.next).toBeNull()
    expect(grouped.finished).toHaveLength(1)
  })
})

describe("matchCountLabel", () => {
  it("usa singular e plural", () => {
    expect([0, 1, 3].map(matchCountLabel)).toEqual(["Nenhuma partida", "1 partida", "3 partidas"])
  })
})
