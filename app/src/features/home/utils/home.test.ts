import { describe, expect, it } from "vitest"
import type { Match } from "@/features/match"
import { makeMatch } from "@/tests/match-fixtures"
import { countGameDays, returnMessage, scheduledByTime } from "./home"

const at = (scheduled_date: string | null, status: Match["status"] = "SCHEDULED"): Match => ({ ...makeMatch({ status }), scheduled_date })

describe("home", () => {
  it("ordena as agendadas por horário, com as sem horário no fim", () => {
    const matches = [at(null), at("2026-12-12T16:00:00"), at("2026-12-12T10:00:00", "FINISHED"), at("2026-12-12T15:30:00")]
    expect(scheduledByTime(matches).map((m) => m.scheduled_date)).toEqual(["2026-12-12T15:30:00", "2026-12-12T16:00:00", null])
  })

  it("conta cada dia de jogo uma vez", () => {
    expect(countGameDays([at("2026-12-12T10:00:00"), at("2026-12-12T11:00:00"), at("2026-12-14T08:00:00"), at(null)])).toBe(2)
  })

  it("diz quando os jogos voltam", () => {
    expect(returnMessage(at("2026-12-14T08:00:00"), "2026-12-12")).toBe("Os jogos voltam na segunda, às 08:00.")
    expect(returnMessage(at("2026-12-19"), "2026-12-12")).toBe("Os jogos voltam no sábado.")
    expect(returnMessage(at("2027-03-01T09:00:00"), "2026-12-12")).toBe("Os jogos voltam em 01/03, às 09:00.")
    expect(returnMessage(undefined, "2026-12-12")).toBe("Ainda não há jogos marcados depois de amanhã.")
  })
})
