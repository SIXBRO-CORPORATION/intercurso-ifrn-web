import { describe, expect, it } from "vitest"
import type { MatchDetail } from "../types/match"
import { resultArt } from "./match-art"

const match = {
  match_id: "m1", modality_name: "Handebol", match_type: "FINAL", match_category: "KNOCKOUT", group_name: null,
  team1: { team_id: "a", name: "Química", score: 21 }, team2: { team_id: "b", name: "Edificações", score: 19 },
  winner_id: "a", modality_configuration: null, sets: [],
} as unknown as MatchDetail

describe("resultArt", () => {
  it("transforma a final em arte de título", () => {
    expect(resultArt(match)).toMatchObject({ title: "CAMPEÃ", subtitle: "Química", score: { values: ["21", "19"] } })
  })

  it("leva o placar dos pênaltis para a arte", () => {
    const art = resultArt({ ...match, team1: { ...match.team1!, score: 1, penalty_score: 4 }, team2: { ...match.team2!, score: 1, penalty_score: 3 } })
    expect(art.footer).toBe("Pênaltis: 4 x 3")
  })

  it("mostra só o resultado nos outros jogos", () => {
    expect(resultArt({ ...match, match_type: "REGULAR", winner_id: null })).toMatchObject({ title: "Fim de jogo", subtitle: "Empate" })
  })
})
