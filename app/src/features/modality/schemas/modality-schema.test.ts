import { describe, expect, it } from "vitest"
import {
  createModalityFormSchema,
  createdModalityResponseSchema,
  modalityListSchema,
  modalityStatusResponseSchema,
} from "./modality-schema"

const valid = {
  name: "  Futsal  ",
  min_members: "5",
  max_members: "10",
  gender_mode: "MALE",
  min_male_members: "",
  min_female_members: "",
  num_periods: "2",
  period_durations_minutes: "20",
  score_type: "GOALS",
  tiebreak_mode: "PENALTIES",
  overtime_duration_minutes: "",
  points_per_set: "",
  final_set_points: "",
  sets_to_win: "",
}

const issues = (input: object) => {
  const result = createModalityFormSchema.safeParse({ ...valid, ...input })
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]))
}

describe("createModalityFormSchema", () => {
  it("normaliza o nome e converte números, sem enviar campos que não se aplicam", () => {
    const result = createModalityFormSchema.parse({ ...valid, min_male_members: "1", points_per_set: "25" })
    expect(result).toEqual({
      name: "Futsal",
      min_members: 5,
      max_members: 10,
      gender_mode: "MALE",
      num_periods: 2,
      period_durations_minutes: 20,
      score_type: "GOALS",
      tiebreak_mode: "PENALTIES",
    })
  })

  it("só envia a duração na prorrogação, e sets não têm desempate", () => {
    expect(issues({ tiebreak_mode: "OVERTIME" })).toHaveProperty("overtime_duration_minutes")
    expect(createModalityFormSchema.parse({ ...valid, tiebreak_mode: "OVERTIME", overtime_duration_minutes: "5" })).toMatchObject({ overtime_duration_minutes: 5 })
    const sets = createModalityFormSchema.parse({ ...valid, tiebreak_mode: "OVERTIME", score_type: "SETS", points_per_set: "25", final_set_points: "15", sets_to_win: "2" })
    expect(sets.tiebreak_mode).toBe("NONE")
    expect(sets).not.toHaveProperty("overtime_duration_minutes")
  })

  it("exige nome, tamanhos e configuração da partida", () => {
    const result = issues({ name: " ", min_members: "0", max_members: "", num_periods: "0", period_durations_minutes: "x" })
    expect(Object.keys(result)).toEqual(expect.arrayContaining(["name", "min_members", "max_members", "num_periods", "period_durations_minutes"]))
  })

  it("rejeita nome acima de 255 caracteres", () => {
    expect(issues({ name: "a".repeat(256) }).name).toBeDefined()
  })

  it("exige máximo maior ou igual ao mínimo", () => {
    expect(issues({ min_members: "6", max_members: "5" }).max_members).toBe("O máximo deve ser maior ou igual ao mínimo.")
  })

  it("misto exige as duas cotas e as envia", () => {
    expect(issues({ gender_mode: "MIXED" })).toMatchObject({
      min_male_members: expect.any(String),
      min_female_members: expect.any(String),
    })
    const result = createModalityFormSchema.parse({ ...valid, gender_mode: "MIXED", min_male_members: "1", min_female_members: "0" })
    expect(result).toMatchObject({ min_male_members: 1, min_female_members: 0 })
  })

  it("misto: a soma das cotas não pode passar do mínimo de jogadores", () => {
    expect(issues({ gender_mode: "MIXED", min_male_members: "3", min_female_members: "3" }).min_members).toBeDefined()
  })

  it("sets exige a configuração de vôlei e a envia", () => {
    expect(issues({ score_type: "SETS" })).toMatchObject({
      points_per_set: expect.any(String),
      final_set_points: expect.any(String),
      sets_to_win: expect.any(String),
    })
    const result = createModalityFormSchema.parse({
      ...valid,
      score_type: "SETS",
      points_per_set: "25",
      final_set_points: "15",
      sets_to_win: "2",
    })
    expect(result).toMatchObject({ points_per_set: 25, final_set_points: 15, sets_to_win: 2 })
  })

  it("rejeita valores de enum desconhecidos", () => {
    expect(issues({ gender_mode: "X", score_type: "Y" })).toMatchObject({ gender_mode: expect.any(String), score_type: expect.any(String) })
  })
})

describe("respostas do backend", () => {
  it("lista traz a configuração achatada, inclusive a de vôlei", () => {
    const item = {
      modality_id: "m1",
      name: "Vôlei",
      min_members: 6,
      max_members: 12,
      gender_mode: "MIXED",
      min_male_members: 2,
      min_female_members: 2,
      active: false,
      num_periods: 1,
      period_durations_minutes: 60,
      score_type: "SETS",
      points_per_set: 25,
      final_set_points: 15,
      sets_to_win: 2,
    }
    expect(modalityListSchema.parse({ data: [item] }).data?.[0]).toMatchObject({ score_type: "SETS", sets_to_win: 2, active: false })
  })

  it("criação devolve a modalidade com a configuração aninhada", () => {
    const data = {
      modality_id: "m1",
      name: "Futsal",
      min_members: 5,
      max_members: 10,
      gender_mode: "MALE",
      min_male_members: null,
      min_female_members: null,
      active: true,
      configuration: { num_periods: 2, period_durations_minutes: 20, score_type: "GOALS", tiebreak_mode: "PENALTIES", metadata: null },
      message: "Modalidade cadastrada com sucesso!",
    }
    expect(createdModalityResponseSchema.parse({ data }).data.modality_id).toBe("m1")
    expect(() => createdModalityResponseSchema.parse({ data: { ...data, modality_id: undefined } })).toThrow()
  })

  it("ativar/desativar devolve o estado novo", () => {
    const data = { modality_id: "m1", name: "Futsal", active: false, message: "Modalidade desativada com sucesso!" }
    expect(modalityStatusResponseSchema.parse({ data }).data.active).toBe(false)
  })
})
