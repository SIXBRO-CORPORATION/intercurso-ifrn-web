import { describe, expect, it } from "vitest"
import { makeMatch } from "@/tests/match-fixtures"
import { countdownLabel, dayTitle, matchDay, mergeLive, slotLabel, weekdayName, weekOf } from "./match-day"

const now = new Date(2026, 11, 12, 15, 25) // sábado

describe("match day", () => {
  it("monta a semana com hoje na terceira posição e acompanha o dia escolhido", () => {
    expect(weekOf("2026-12-12", now)).toEqual(["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"])
    expect(weekOf("2026-12-17", now)[0]).toBe("2026-12-17")
    expect(weekOf("2026-12-09", now)).toContain("2026-12-09")
    expect(weekOf("2026-12-09", now)[0]).toBe("2026-12-03")
  })

  it("escreve o dia e o horário como na interface", () => {
    expect(dayTitle("2026-12-12")).toBe("Sábado, 12 de dezembro")
    expect(weekdayName("2026-12-14")).toBe("segunda")
    expect(slotLabel("2026-12-12T16:45:00", now)).toBe("Hoje às 16:45")
    expect(slotLabel("2026-12-18T09:00:00", now)).toBe("Sex 18 às 09:00")
    expect(slotLabel("2026-12-18", now)).toBe("Sex 18")
    expect(slotLabel("inválida", now)).toBeNull()
  })

  it("conta o tempo até o início só nas próximas 24 horas", () => {
    expect(countdownLabel("2026-12-12T16:45:00", now)).toBe("Hoje, em 1h 20")
    expect(countdownLabel("2026-12-12T15:35:00", now)).toBe("Hoje, em 10 min")
    expect(countdownLabel("2026-12-12T15:00:00", now)).toBe("Hoje")
    expect(countdownLabel("2026-12-15T15:00:00", now)).toBe("Ter 15")
    expect(countdownLabel(null, now)).toBeNull()
  })

  it("usa o dia local e junta as ao vivo sem repetir", () => {
    const match = { ...makeMatch(), scheduled_date: "2026-12-12T23:30:00" }
    expect(matchDay(match)).toBe("2026-12-12")
    const other = { ...match, match_id: "m2" }
    expect(mergeLive([match], [match, other]).map((m) => m.match_id)).toEqual(["m2", "m1"])
  })
})
