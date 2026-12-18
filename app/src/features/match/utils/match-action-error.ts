import { isAxiosError } from "axios"

const GENERIC = "Não foi possível executar a ação. Tente novamente."

/** O pedido pode ter chegado ao servidor: repetir sem conferir duplica o lance. */
export const TIMEOUT_MESSAGE = "O servidor demorou para responder. Confira os lances antes de repetir."

export function parseMatchActionError(error: unknown) {
  if (isAxiosError(error) && error.code === "ECONNABORTED") return TIMEOUT_MESSAGE
  if (!isAxiosError(error) || !error.response) return GENERIC
  const { status, data } = error.response
  if (status === 403) return "Você não tem permissão para controlar esta partida."
  if (status === 400 && typeof data?.error === "string" && data.error) return data.error
  return GENERIC
}
