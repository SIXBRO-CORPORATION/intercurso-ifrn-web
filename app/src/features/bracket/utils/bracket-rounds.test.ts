import { describe, expect, it } from "vitest"
import { groupKnockoutRounds } from "./bracket-rounds"

const m = (match_id: string, match_category: string, round_name: string | null, round_order: number | null) =>
  ({ match_id, match_category, round_name, round_order }) as never

describe("groupKnockoutRounds", () => {
  it("agrupa o mata-mata por rodada, da mais distante da final até a final, e ignora partidas de grupo", () => {
    const rounds = groupKnockoutRounds([
      m("f", "KNOCKOUT", "Final", 3),
      m("g", "GROUP", null, null),
      m("q1", "KNOCKOUT", "Quartas de final", 1),
      m("s1", "KNOCKOUT", "Semifinal", 2),
      m("q2", "KNOCKOUT", "Quartas de final", 1),
    ])
    expect(rounds.map((r) => r.name)).toEqual(["Quartas de final", "Semifinal", "Final"])
    expect(rounds[0].matches.map((x) => x.match_id)).toEqual(["q1", "q2"])
  })

  it("devolve lista vazia sem mata-mata", () => {
    expect(groupKnockoutRounds([m("g", "GROUP", null, null)])).toEqual([])
  })
})

describe("groupKnockoutRounds com disputa de 3º lugar", () => {
  it("separa a disputa de 3º lugar da final, que têm o mesmo round_order", () => {
    const rounds = groupKnockoutRounds([
      m("t", "KNOCKOUT", "Disputa de 3º lugar", 3),
      m("f", "KNOCKOUT", "Final", 3),
      m("s", "KNOCKOUT", "Semifinal", 2),
    ])
    expect(rounds.map((r) => [r.name, r.matches.map((x) => x.match_id)])).toEqual([
      ["Semifinal", ["s"]],
      ["Disputa de 3º lugar", ["t"]],
      ["Final", ["f"]],
    ])
  })
})
