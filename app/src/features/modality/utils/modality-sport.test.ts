import { describe, expect, it } from "vitest"
import { modalitySport } from "./modality-sport"

describe("modalitySport", () => {
  it.each([
    ["Handebol feminino", "handball"],
    ["Basquete misto", "basketball"],
    ["Vôlei misto", "volleyball"],
    ["  VOLEI masculino", "volleyball"],
    ["Futsal feminino", "football"],
    ["Futebol de campo", "football"],
  ])("reconhece %s", (name, sport) => {
    expect(modalitySport(name)).toBe(sport)
  })

  it("usa futebol para nomes sem esporte conhecido", () => {
    expect(modalitySport("Xadrez")).toBe("football")
  })
})
