import { GENDER_MODE_LABELS } from "../constants"
import type { GenderMode, Modality } from "../schemas/modality-schema"

type SizeRule = Pick<Modality, "min_members" | "max_members">
type GenderRule = Pick<Modality, "gender_mode" | "min_male_members" | "min_female_members">

function plural(count: number, singular: string, pluralForm: string) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export function getGenderModeLabel(mode: GenderMode) {
  return GENDER_MODE_LABELS[mode]
}

export function getTeamSizeLabel({ min_members, max_members }: SizeRule) {
  if (min_members === max_members) return plural(max_members, "jogador", "jogadores")
  return `${min_members} a ${max_members} jogadores`
}

export function getGenderRequirements({ gender_mode, min_male_members, min_female_members }: GenderRule) {
  if (gender_mode !== "MIXED") return []
  const requirements: string[] = []
  if (min_male_members && min_male_members > 0) {
    requirements.push(`mín. ${plural(min_male_members, "homem", "homens")}`)
  }
  if (min_female_members && min_female_members > 0) {
    requirements.push(`mín. ${plural(min_female_members, "mulher", "mulheres")}`)
  }
  return requirements
}

export function isGenderCompatible(mode: GenderMode, gender: "MALE" | "FEMALE" | null | undefined) {
  return mode === "MIXED" || !gender || mode === gender
}

type PlayRule = Pick<Modality, "num_periods" | "period_durations_minutes" | "score_type" | "points_per_set" | "sets_to_win">

/** "Misto, mín. 2 de cada"; "Feminino". */
export function getWhoPlaysLabel(rule: GenderRule) {
  const label = getGenderModeLabel(rule.gender_mode)
  if (rule.gender_mode !== "MIXED") return label
  const male = rule.min_male_members ?? 0
  const female = rule.min_female_members ?? 0
  if (!male && !female) return label
  if (male === female) return `${label}, mín. ${male} de cada`
  return `${label}, ${getGenderRequirements(rule).join(" e ")}`
}

/** "2 tempos de 20 min"; "Melhor de 3 sets, 25 pontos". Null sem configuração. */
export function getPlayFormatLabel(rule: PlayRule) {
  if (rule.score_type === "SETS" && rule.sets_to_win) {
    const points = rule.points_per_set ? `, ${rule.points_per_set} pontos` : ""
    return `Melhor de ${rule.sets_to_win * 2 - 1} sets${points}`
  }
  if (!rule.num_periods) return null
  const periods = plural(rule.num_periods, "tempo", "tempos")
  return rule.period_durations_minutes ? `${periods} de ${rule.period_durations_minutes} min` : periods
}

const SCORE_NOUNS: Record<string, string> = { GOALS: "gols", POINTS: "pontos", SETS: "sets" }

/** "Placar em gols". */
export function getScoreLabel(scoreType: string | null | undefined) {
  const noun = scoreType ? SCORE_NOUNS[scoreType] : undefined
  return noun ? `Placar em ${noun}` : null
}

const GENDER_PHRASES = { MALE: "só homens", FEMALE: "só mulheres", MIXED: "misto" } as const

type ReadRule = GenderRule & SizeRule & PlayRule & { name: string }

/** Frase que o aluno lê na inscrição: "Futsal feminino: 5 a 10 atletas, só mulheres, 2 tempos de 20 minutos." */
export function getStudentRuleSentence(rule: ReadRule) {
  const size = rule.min_members === rule.max_members ? plural(rule.max_members, "atleta", "atletas") : `${rule.min_members} a ${rule.max_members} atletas`
  const male = rule.min_male_members ?? 0
  const female = rule.min_female_members ?? 0
  const gender =
    rule.gender_mode === "MIXED" && (male || female)
      ? male === female
        ? `misto com mín. ${male} de cada`
        : `misto com ${getGenderRequirements(rule).join(" e ")}`
      : GENDER_PHRASES[rule.gender_mode]
  const play = getPlayFormatLabel(rule)?.replace(/ min$/, " minutos")
  return `${rule.name || "Nova modalidade"}: ${[size, gender, play].filter(Boolean).join(", ")}.`
}
