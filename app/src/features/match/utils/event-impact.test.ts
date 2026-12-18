import { describe, expect, it } from "vitest"
import { makeMatch, finishedSets } from "@/tests/match-fixtures"
import { eventImpact, linkedEvents } from "./event-impact"

const ev = (event_id: string, event_type: string, extra: Partial<{ team_id: string; player_id: string; clock_seconds: number }> = {}) => ({ event_id, event_type, clock_seconds: 0, ...extra })

describe("eventImpact", () => {
  it("bloqueia início e fim de tempo", () => {
    const match = makeMatch({ timeline: [ev("p", "PERIOD_START")] })
    expect(eventImpact(match, "p")?.kind).toBe("blocked")
  })

  it("mostra o placar antes e depois e quando o vencedor muda", () => {
    const match = makeMatch({ setsWon: null, status: "FINISHED", score: [21, 20], timeline: [ev("g", "GOAL", { team_id: "t1" })] })
    const impact = eventImpact(match, "g")
    expect(impact).toMatchObject({ kind: "delete", scoring: { before: [21, 20], after: [20, 20] }, winner: { before: "Falcões", after: null, changes: true } })
  })

  it("mantém o vencedor quando o gol não decide", () => {
    const match = makeMatch({ setsWon: null, status: "FINISHED", score: [21, 20], timeline: [ev("g", "GOAL", { team_id: "t2" })] })
    expect(eventImpact(match, "g")).toMatchObject({ scoring: { after: [21, 19] }, winner: { changes: false } })
  })

  it("não mostra vencedora enquanto a partida está em andamento", () => {
    const match = makeMatch({ setsWon: null, score: [1, 0], timeline: [ev("g", "GOAL", { team_id: "t1" })] })
    expect(eventImpact(match, "g")).toMatchObject({ winner: null })
  })

  it("no vôlei, ponto de set fechado pode reabrir o set", () => {
    const sets = finishedSets(1).map((s) => ({ ...s, team1_points: 25, team2_points: 22 }))
    const match = makeMatch({ sets, status: "FINISHED", setsWon: [1, 0], timeline: [ev("a", "POINT", { team_id: "t1" }), ev("e", "SET_END")] })
    expect(eventImpact(match, "a")).toMatchObject({ scoring: { label: "1º set", before: [25, 22], after: [24, 22] }, setReopens: true })
  })

  it.each([
    { set: 1, points: [26, 24], team: "t1", reopens: true },
    { set: 5, points: [15, 10], team: "t2", reopens: false },
    { set: 5, points: [15, 13], team: "t1", reopens: true },
  ])("no vôlei, set $set em $points: reabre = $reopens", ({ set, points, team, reopens }) => {
    const sets = finishedSets(set).map((s) => ({ ...s, team1_points: points[0], team2_points: points[1] }))
    const ends = Array.from({ length: set - 1 }, (_, n) => ev(`end${n}`, "SET_END"))
    const match = makeMatch({ sets, timeline: [...ends, ev("a", "POINT", { team_id: team })] })
    expect(eventImpact(match, "a")).toMatchObject({ setReopens: reopens })
  })

  it("pênalti convertido muda só os pênaltis", () => {
    const match = makeMatch({ setsWon: null, status: "FINISHED", score: [2, 2], penalty: [4, 3], timeline: [ev("k", "PENALTY_GOAL", { team_id: "t1" })] })
    expect(eventImpact(match, "k")).toMatchObject({ scoring: { label: "Pênaltis", before: [4, 3], after: [3, 3] }, winner: { after: null, changes: true } })
  })
})

describe("linkedEvents", () => {
  const timeline = [
    ev("y1", "CARD_YELLOW", { player_id: "p", clock_seconds: 360 }),
    ev("y2", "CARD_YELLOW", { player_id: "p", clock_seconds: 1080 }),
    ev("x", "EXPULSION", { player_id: "p", clock_seconds: 1080 }),
  ]

  it("o 2º amarelo leva a expulsão e a expulsão leva o amarelo", () => {
    expect(linkedEvents(timeline, timeline[1]).map((e) => e.event_id)).toEqual(["x"])
    expect(linkedEvents(timeline, timeline[2]).map((e) => e.event_id)).toEqual(["y2"])
  })

  it("o 1º amarelo sai sozinho", () => {
    expect(linkedEvents(timeline, timeline[0])).toEqual([])
  })
})
