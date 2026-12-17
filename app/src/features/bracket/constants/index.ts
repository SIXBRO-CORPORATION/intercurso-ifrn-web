import type { BracketFormat, BracketSummary } from "../schemas/bracket-schema"

export const BRACKET_FORMAT_LABELS = {
  KNOCKOUT: "Mata-mata",
  GROUP_STAGE_KNOCKOUT: "Grupos + mata-mata",
  ROUND_ROBIN: "Pontos corridos",
  TRIANGULAR: "Triangular",
} as const satisfies Record<BracketFormat, string>

export const BRACKET_STATUS_BADGES = {
  DRAFT: { label: "Rascunho", variant: "neutral" },
  ACTIVE: { label: "Em andamento", variant: "success" },
  FINISHED: { label: "Finalizado", variant: "neutral" },
} as const satisfies Record<BracketSummary["status"], { label: string; variant: string }>

// Chaves de `configuration` que o backend sugere e aceita de volta.
export const CONFIGURATION_LABELS: Record<string, string> = {
  num_groups: "Número de grupos",
  classified_per_group: "Classificados por grupo",
  has_third_place: "Disputa de 3º lugar",
}
