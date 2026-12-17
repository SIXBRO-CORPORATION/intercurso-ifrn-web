import { describe, expect, it } from "vitest"
import type { BracketMatch } from "../schemas/bracket-schema"
import { groupStatusLabel, playedMatches, signed } from "./group-progress"

const match = (group_name: string, status: string) => ({ group_name, status }) as BracketMatch

describe("group progress", () => {
  it("conta os jogos que faltam no grupo", () => {
    const matches = [match("A", "FINISHED"), match("B", "FINISHED"), match("B", "SCHEDULED"), match("C", "SCHEDULED"), match("C", "IN_PROGRESS")]
    expect(["A", "B", "C", "D"].map((name) => groupStatusLabel(name, matches))).toEqual(["Encerrado", "1 jogo restante", "2 jogos restantes", null])
  })

  it("soma os jogos e assina o saldo", () => {
    expect(playedMatches({ wins: 2, draws: 1, losses: 1 })).toBe(4)
    expect([signed(11), signed(0), signed(-4)]).toEqual(["+11", "0", "−4"])
  })
})
