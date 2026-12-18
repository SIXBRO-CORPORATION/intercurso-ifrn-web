import type { BracketFormat, BracketSummary } from "../schemas/bracket-schema"

export const BRACKET_FORMAT_LABELS = {
  KNOCKOUT: "Mata-mata",
  GROUP_STAGE_KNOCKOUT: "Grupos e mata-mata",
  ROUND_ROBIN: "Todos contra todos",
  TRIANGULAR: "Triangular",
} as const satisfies Record<BracketFormat, string>

/** Explicação curta de cada formato na escolha da chave. */
export const BRACKET_FORMAT_DESCRIPTIONS = {
  KNOCKOUT: "Quem perde sai; algumas equipes podem passar direto na 1ª rodada",
  GROUP_STAGE_KNOCKOUT: "Grupos primeiro, depois os classificados vão para o mata-mata",
  ROUND_ROBIN: "Todo mundo joga contra todo mundo; mais jogos",
  TRIANGULAR: "Só para 3 equipes",
} as const satisfies Record<BracketFormat, string>

export const BRACKET_STATUS_BADGES = {
  DRAFT: { label: "Rascunho", variant: "warning" },
  ACTIVE: { label: "Em andamento", variant: "success" },
  FINISHED: { label: "Finalizado", variant: "neutral" },
} as const satisfies Record<BracketSummary["status"], { label: string; variant: string }>

// Chaves de `configuration` que o backend sugere e aceita de volta.
export const CONFIGURATION_LABELS: Record<string, string> = {
  num_groups: "Número de grupos",
  classified_per_group: "Classificados por grupo",
  has_third_place: "Disputa de 3º lugar",
}

/** Critérios do Art. 28, na ordem em que o backend os aplica. */
export const TIEBREAK_CRITERIA = {
  HEAD_TO_HEAD: "Confronto direto",
  WINS: "Mais vitórias",
  HEAD_TO_HEAD_GOAL_DIFFERENCE: "Saldo entre as empatadas",
  HEAD_TO_HEAD_GOAL_AVERAGE: "Média entre as empatadas",
  GOALS_AGAINST: "Menos sofridos",
  GOAL_DIFFERENCE: "Saldo geral",
  GOAL_AVERAGE: "Média geral",
  DRAW_LOTS: "Sorteio",
} as const
