import type { BracketDetail, BracketMatch, BracketSummary } from "../schemas/bracket-schema"

// Cada função devolve o motivo do bloqueio, ou null quando a ação está liberada.
// `available_actions` vem do backend e é quem decide; o resto só explica.
const FINISHED = "Chaveamentos finalizados não podem ser alterados."

export function resortBlockReason(bracket: Pick<BracketSummary, "status" | "started_matches" | "available_actions">) {
  if (bracket.available_actions.includes("resort")) return null
  if (bracket.status === "FINISHED") return FINISHED
  if (bracket.started_matches > 0) return "Não é possível re-sortear: já existem partidas iniciadas ou finalizadas neste chaveamento."
  return "Este chaveamento não pode ser re-sorteado."
}

export function knockoutDrawBlockReason(bracket: BracketDetail) {
  if (bracket.available_actions.includes("draw_knockout")) return null
  if (bracket.status === "FINISHED") return FINISHED
  if (bracket.format !== "GROUP_STAGE_KNOCKOUT") return "Este chaveamento não possui fase de grupos para sortear o mata-mata."
  const pending = bracket.matches.filter((match) => match.match_category === "GROUP" && match.status !== "FINISHED").length
  if (pending) return `A fase de grupos ainda não foi concluída. Partidas de grupo pendentes: ${pending}.`
  if (bracket.matches.some((match) => match.match_category === "KNOCKOUT" && (match.team1_id || match.team2_id)))
    return "O mata-mata deste chaveamento já foi sorteado."
  return "Não há partidas de mata-mata para receber os classificados."
}

// O backend bloqueia edição e exclusão por partida, não pelo chaveamento inteiro.
export function matchChangeBlockReason({ status }: Pick<BracketMatch, "status">) {
  return status === "SCHEDULED" ? null : "Somente partidas agendadas podem ser editadas ou excluídas."
}
