import { z } from "zod"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"

export const GENDER_MODES = ["MALE", "FEMALE", "MIXED"] as const
export const SCORE_TYPES = ["GOALS", "POINTS", "SETS"] as const
export const TIEBREAK_MODES = ["PENALTIES", "OVERTIME", "NONE"] as const

export const modalitySchema = z.object({
  modality_id: z.string(),
  name: z.string(),
  min_members: z.number().int(),
  max_members: z.number().int(),
  gender_mode: z.enum(GENDER_MODES),
  min_male_members: z.number().int().nullish(),
  min_female_members: z.number().int().nullish(),
  active: z.boolean(),
  photo: z.string().nullish(),
  num_periods: z.number().int().nullish(),
  period_durations_minutes: z.number().nullish(),
  score_type: z.string().nullish(),
  tiebreak_mode: z.string().nullish(),
  overtime_duration_minutes: z.number().int().nullish(),
  points_per_set: z.number().int().nullish(),
  final_set_points: z.number().int().nullish(),
  sets_to_win: z.number().int().nullish(),
})

export const modalityListSchema = envelopeSchema(z.array(modalitySchema).nullable())

// POST /modality/ devolve a configuração aninhada (a listagem a devolve achatada).
export const createdModalityResponseSchema = envelopeSchema(
  z.object({
    modality_id: z.string(),
    name: z.string(),
    min_members: z.number().int(),
    max_members: z.number().int(),
    gender_mode: z.enum(GENDER_MODES),
    min_male_members: z.number().int().nullish(),
    min_female_members: z.number().int().nullish(),
    active: z.boolean(),
    configuration: z
      .object({
        num_periods: z.number().int(),
        period_durations_minutes: z.number().int(),
        score_type: z.enum(SCORE_TYPES),
        tiebreak_mode: z.enum(TIEBREAK_MODES),
        overtime_duration_minutes: z.number().int().nullish(),
        points_per_set: z.number().int().nullish(),
        final_set_points: z.number().int().nullish(),
        sets_to_win: z.number().int().nullish(),
      })
      .nullish(),
  }),
)

// PATCH /modality/{id}/ só alterna `active`; o backend não edita os demais campos.
export const modalityStatusResponseSchema = envelopeSchema(
  z.object({ modality_id: z.string(), name: z.string(), active: z.boolean() }),
)

// Campos de formulário chegam como texto; vazio vira ausente.
const blankToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value)
const int = (message: string, min: number) => z.coerce.number<string>(message).int(message).min(min, message)
const requiredInt = (message: string) => int(message, 1)
const optionalInt = (min: number) => z.preprocess(blankToUndefined, int("Informe um número inteiro.", min).optional())

export const createModalityFormSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome da modalidade.").max(255, "Use no máximo 255 caracteres."),
    min_members: requiredInt("Informe o mínimo de jogadores (pelo menos 1)."),
    max_members: requiredInt("Informe o máximo de jogadores (pelo menos 1)."),
    gender_mode: z.enum(GENDER_MODES, "Selecione o modo de gênero."),
    min_male_members: optionalInt(0),
    min_female_members: optionalInt(0),
    num_periods: requiredInt("Informe o número de períodos (pelo menos 1)."),
    period_durations_minutes: requiredInt("Informe a duração do período em minutos (pelo menos 1)."),
    score_type: z.enum(SCORE_TYPES, "Selecione o sistema de pontuação."),
    tiebreak_mode: z.enum(TIEBREAK_MODES, "Selecione como desempatar."),
    overtime_duration_minutes: optionalInt(1),
    points_per_set: optionalInt(1),
    final_set_points: optionalInt(1),
    sets_to_win: optionalInt(1),
  })
  .superRefine((form, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
    if (form.max_members < form.min_members) fail("max_members", "O máximo deve ser maior ou igual ao mínimo.")
    if (form.gender_mode === "MIXED") {
      if (form.min_male_members === undefined) fail("min_male_members", "Informe o mínimo de homens.")
      if (form.min_female_members === undefined) fail("min_female_members", "Informe o mínimo de mulheres.")
      if ((form.min_male_members ?? 0) + (form.min_female_members ?? 0) > form.min_members) {
        fail("min_members", "O mínimo de jogadores deve cobrir as cotas de homens e mulheres.")
      }
    }
    if (form.score_type !== "SETS" && form.tiebreak_mode === "OVERTIME" && form.overtime_duration_minutes === undefined) {
      fail("overtime_duration_minutes", "Informe os minutos da prorrogação.")
    }
    if (form.score_type === "SETS") {
      if (form.points_per_set === undefined) fail("points_per_set", "Informe os pontos por set.")
      if (form.final_set_points === undefined) fail("final_set_points", "Informe os pontos do set final.")
      if (form.sets_to_win === undefined) fail("sets_to_win", "Informe os sets para vencer.")
    }
  })
  // Só envia o que se aplica: cotas só no misto, config de sets só em SETS (o backend rejeita cotas fora do misto).
  .transform(({ min_male_members, min_female_members, points_per_set, final_set_points, sets_to_win, overtime_duration_minutes, ...base }) => ({
    ...base,
    // Sets não empatam: o backend recusa prorrogação neles.
    ...(base.score_type === "SETS" && { tiebreak_mode: "NONE" as const }),
    ...(base.score_type !== "SETS" && base.tiebreak_mode === "OVERTIME" && { overtime_duration_minutes }),
    ...(base.gender_mode === "MIXED" && { min_male_members, min_female_members }),
    ...(base.score_type === "SETS" && { points_per_set, final_set_points, sets_to_win }),
  }))

export type Modality = z.infer<typeof modalitySchema>
export type GenderMode = (typeof GENDER_MODES)[number]
export type ScoreType = (typeof SCORE_TYPES)[number]
export type CreateModalityForm = z.output<typeof createModalityFormSchema>
export type CreateModalityFormInput = z.input<typeof createModalityFormSchema>
