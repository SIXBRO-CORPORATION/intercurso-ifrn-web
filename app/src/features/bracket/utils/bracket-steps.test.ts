import { describe, expect, it } from "vitest"
import { bracketSteps, roundLabel } from "./bracket-steps"

describe("bracketSteps", () => {
  it("marca a etapa atual conforme o status da chave", () => {
    expect(bracketSteps(undefined).map((step) => step.state)).toEqual(["current", "next", "next"])
    expect(bracketSteps("DRAFT").map((step) => step.state)).toEqual(["done", "current", "next"])
    expect(bracketSteps("ACTIVE").map((step) => step.state)).toEqual(["done", "done", "done"])
  })
})

describe("roundLabel", () => {
  it("numera as rodadas", () => {
    expect([0, 1].map(roundLabel)).toEqual(["1ª rodada", "2ª rodada"])
  })
})
