import { describe, expect, it } from "vitest"
import type { BracketRound } from "./bracket-rounds"
import { layoutRounds } from "./bracket-layout"

const round = (order: number, count: number) =>
  ({ name: `R${order}`, order, matches: Array.from({ length: count }, (_, i) => ({ match_id: `${order}-${i}` })) }) as BracketRound

describe("layoutRounds", () => {
  it("centraliza as rodadas e liga só o que é certo: as semifinais à final", () => {
    const { placed, lines, width, height } = layoutRounds([round(1, 4), round(2, 2), round(3, 1)])
    expect(placed.get("1-0")).toMatchObject({ x: 0, y: 36 })
    expect(placed.get("2-0")).toMatchObject({ x: 264, y: 101 })
    expect(placed.get("3-0")).toMatchObject({ x: 528, y: 231 })
    expect(lines).toHaveLength(2)
    expect([width, height]).toEqual([1016, 556])
  })
})
