import { describe, expect, it } from "vitest"
import { makeMatch } from "@/tests/match-fixtures"
import { consolePhase, eventSentence, isLastPeriod, minuteLabel, needsTieBreak, rosterWithCards } from "./match-console"

const ev = (event_id: string, event_type: string, extra: Partial<{ team_id: string; player_id: string; clock_seconds: number }> = {}) => ({ event_id, event_type, clock_seconds: 0, ...extra })

describe("consolePhase", () => {
  it("segue o status e o estado do período", () => {
    expect(consolePhase(makeMatch({ status: "SCHEDULED" }))).toBe("pre")
    expect(consolePhase(makeMatch({ status: "FINISHED" }))).toBe("finished")
    expect(consolePhase(makeMatch({ shootoutActive: true }))).toBe("shootout")
    expect(consolePhase(makeMatch())).toBe("live")
  })

  it("é intervalo quando o período acabou e ainda há outro", () => {
    const match = { ...makeMatch({ setsWon: null, timeline: [ev("1", "MATCH_STARTED"), ev("2", "PERIOD_END")] }), modality_configuration: { num_periods: 2 } }
    expect(consolePhase(match)).toBe("break")
  })
})

describe("needsTieBreak", () => {
  it("só no mata-mata empatado no último tempo", () => {
    const base = { setsWon: null, score: [2, 2] as [number, number], category: "KNOCKOUT" }
    const config = { num_periods: 2 }
    expect(needsTieBreak({ ...makeMatch(base), current_period: 2, modality_configuration: config })).toBe(true)
    expect(needsTieBreak({ ...makeMatch(base), current_period: 1, modality_configuration: config })).toBe(false)
    expect(needsTieBreak({ ...makeMatch({ ...base, category: "GROUP" }), current_period: 2, modality_configuration: config })).toBe(false)
  })

  it("sem número de períodos o tempo atual é o último", () => {
    expect(isLastPeriod(makeMatch({ setsWon: null }))).toBe(true)
  })
})

describe("textos", () => {
  it("minuto com dois dígitos e apóstrofo", () => {
    expect(minuteLabel(0)).toBe("00'")
    expect(minuteLabel(12 * 60 + 40)).toBe("12'")
  })

  it("frase do lance com primeiro nome ou nome completo", () => {
    const row = { eventType: "GOAL", label: "Gol", player: "Larissa Medeiros", team: "Química" }
    expect(eventSentence(row)).toBe("Gol de Larissa (Química)")
    expect(eventSentence(row, true)).toBe("Gol de Larissa Medeiros (Química)")
    expect(eventSentence({ eventType: "SET_END", label: "Fim do set 1", player: null, team: null })).toBe("Fim do set 1")
  })
})

describe("rosterWithCards", () => {
  it("marca amarelos e expulsões por atleta", () => {
    const players = [{ user_id: "a", name: "Ana" }, { user_id: "b", name: "Bia" }]
    const timeline = [ev("1", "CARD_YELLOW", { player_id: "a" }), ev("2", "EXPULSION", { player_id: "b" })]
    expect(rosterWithCards(players, timeline)).toEqual([
      { id: "a", name: "Ana", yellow: 1, expelled: false },
      { id: "b", name: "Bia", yellow: 0, expelled: true },
    ])
  })
})
