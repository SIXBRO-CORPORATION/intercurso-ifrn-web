import type { BracketSummary } from "../schemas/bracket-schema"

export type StepState = "done" | "current" | "next"

/**
 * Etapas da chave no painel do monitor: escolher o formato, revisar o rascunho e publicar.
 * Sem chave, o formato é a etapa atual; em rascunho, a revisão; ativa ou encerrada, tudo feito.
 */
export function bracketSteps(status: BracketSummary["status"] | undefined) {
  const current = status === undefined ? 0 : status === "DRAFT" ? 1 : 3
  return ["Formato", "Rascunho", "Publicada"].map((label, index) => ({
    label,
    state: (index < current ? "done" : index === current ? "current" : "next") as StepState,
  }))
}

/** Rótulo de cada barra de jogos por rodada. A prévia não diz o nome da fase, então só numera. */
export const roundLabel = (index: number) => `${index + 1}ª rodada`
