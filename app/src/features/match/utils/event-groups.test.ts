import { describe, expect, it } from "vitest"
import { makeMatch } from "@/tests/match-fixtures"
import { eventGroups } from "./event-groups"

const ev = (event_id: string, event_type: string, clock_seconds = 0, extra: object = {}) => ({ event_id, event_type, clock_seconds, ...extra })

describe("eventGroups", () => {
  it("separa por tempo e põe o lance mais novo primeiro", () => {
    const match = makeMatch({
      setsWon: null,
      timeline: [ev("s", "MATCH_STARTED"), ev("g1", "GOAL", 60, { team_id: "t1" }), ev("e", "PERIOD_END", 1200), ev("p2", "PERIOD_START", 1200), ev("g2", "GOAL", 1300, { team_id: "t2" })],
    })
    const groups = eventGroups(match)
    expect(groups.map((g) => g.label)).toEqual(["1º tempo", "2º tempo"])
    expect(groups[1].rows.map((r) => r.id)).toEqual(["g2", "p2"])
    expect(groups[0].rows.at(-1)?.correctable).toBe(false)
    expect(groups[1].rows[0]).toMatchObject({ minute: "21'", team: "Tigres" })
  })

  it("não abre o 2º tempo por um PERIOD_START sem fim antes", () => {
    const match = makeMatch({ setsWon: null, timeline: [ev("p1", "PERIOD_START"), ev("g", "GOAL", 5)] })
    expect(eventGroups(match)).toHaveLength(1)
  })

  it("no vôlei agrupa por set", () => {
    const match = makeMatch({ timeline: [ev("a", "POINT"), ev("end", "SET_END"), ev("b", "POINT")] })
    expect(eventGroups(match).map((g) => g.label)).toEqual(["1º set", "2º set"])
  })
})
