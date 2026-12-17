import { describe, expect, it } from "vitest"
import { getGenderRequirements, getPlayFormatLabel, getScoreLabel, getStudentRuleSentence, getTeamSizeLabel, getWhoPlaysLabel, isGenderCompatible } from "./modality-rules"

describe("getTeamSizeLabel", () => {
  it("mostra faixa quando mínimo e máximo diferem", () => {
    expect(getTeamSizeLabel({ min_members: 5, max_members: 10 })).toBe("5 a 10 jogadores")
  })

  it("mostra valor único e concorda o plural", () => {
    expect(getTeamSizeLabel({ min_members: 2, max_members: 2 })).toBe("2 jogadores")
    expect(getTeamSizeLabel({ min_members: 1, max_members: 1 })).toBe("1 jogador")
  })
})

describe("getGenderRequirements", () => {
  it("só exige composição em modalidades mistas", () => {
    expect(getGenderRequirements({ gender_mode: "MALE", min_male_members: 3, min_female_members: 2 })).toEqual([])
  })

  it("lista mínimos de homens e mulheres com plural correto", () => {
    expect(getGenderRequirements({ gender_mode: "MIXED", min_male_members: 1, min_female_members: 2 })).toEqual([
      "mín. 1 homem",
      "mín. 2 mulheres",
    ])
  })

  it("ignora mínimos nulos ou zerados", () => {
    expect(getGenderRequirements({ gender_mode: "MIXED", min_male_members: 0, min_female_members: null })).toEqual([])
  })
})

describe("isGenderCompatible", () => {
  it("modalidade mista aceita qualquer gênero", () => {
    expect(isGenderCompatible("MIXED", "FEMALE")).toBe(true)
  })

  it("modalidade masculina/feminina exige o mesmo gênero", () => {
    expect(isGenderCompatible("MALE", "MALE")).toBe(true)
    expect(isGenderCompatible("FEMALE", "MALE")).toBe(false)
  })

  it("gênero desconhecido não bloqueia (o backend decide)", () => {
    expect(isGenderCompatible("FEMALE", null)).toBe(true)
  })
})

describe("rótulos das regras do monitor", () => {
  const futsal = {
    name: "Futsal feminino",
    gender_mode: "FEMALE" as const,
    min_members: 5,
    max_members: 10,
    num_periods: 2,
    period_durations_minutes: 20,
    score_type: "GOALS",
  }

  it("descreve quem joga", () => {
    expect(getWhoPlaysLabel(futsal)).toBe("Feminino")
    expect(getWhoPlaysLabel({ gender_mode: "MIXED", min_male_members: 2, min_female_members: 2 })).toBe("Misto, mín. 2 de cada")
    expect(getWhoPlaysLabel({ gender_mode: "MIXED", min_male_members: 1, min_female_members: 3 })).toBe("Misto, mín. 1 homem e mín. 3 mulheres")
  })

  it("descreve como se joga e o placar", () => {
    expect(getPlayFormatLabel(futsal)).toBe("2 tempos de 20 min")
    expect(getPlayFormatLabel({ score_type: "SETS", sets_to_win: 2, points_per_set: 25 })).toBe("Melhor de 3 sets, 25 pontos")
    expect(getPlayFormatLabel({})).toBeNull()
    expect(getScoreLabel("POINTS")).toBe("Placar em pontos")
    expect(getScoreLabel(null)).toBeNull()
  })

  it("monta a frase que o aluno lê", () => {
    expect(getStudentRuleSentence(futsal)).toBe("Futsal feminino: 5 a 10 atletas, só mulheres, 2 tempos de 20 minutos.")
    expect(getStudentRuleSentence({ ...futsal, name: "", gender_mode: "MIXED", min_male_members: 2, min_female_members: 2 })).toBe(
      "Nova modalidade: 5 a 10 atletas, misto com mín. 2 de cada, 2 tempos de 20 minutos.",
    )
  })
})
