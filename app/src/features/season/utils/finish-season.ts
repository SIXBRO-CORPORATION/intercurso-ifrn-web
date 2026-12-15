import { isAxiosError } from "axios"
import type { Season } from "../schemas/season-schema"

const GENERIC = "Não foi possível finalizar a temporada. Tente novamente."

// O backend só valida o status; as partidas pendentes são bloqueadas aqui, antes de enviar.
export function getFinishBlock(status: Season["status"], pendingMatches: number) {
  if (status === "FINISHED") return "Esta temporada já foi finalizada."
  if (status !== "IN_PROGRESS") return "Apenas temporadas em andamento podem ser finalizadas."
  if (pendingMatches > 0) {
    const label = pendingMatches === 1 ? "1 partida pendente" : `${pendingMatches} partidas pendentes`
    return `Há ${label}. Finalize ou cancele antes de encerrar a temporada.`
  }
  return null
}

export function parseFinishSeasonError(error: unknown) {
  if (!isAxiosError(error) || !error.response) return GENERIC
  const { status, data } = error.response
  if (status === 401) return "Sua sessão expirou. Entre novamente para finalizar a temporada."
  if (status === 403) return "Você não tem permissão para finalizar temporadas."
  if (status === 404) return "Temporada não encontrada."
  if (status === 422) return "Informe o nome da temporada para confirmar."
  // O backend devolve mensagens em português para as regras de negócio (status, nome de confirmação).
  if ((status === 400 || status === 409) && typeof data === "object" && data !== null && typeof data.error === "string" && data.error) return data.error
  return GENERIC
}
