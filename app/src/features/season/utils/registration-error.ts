import { isAxiosError } from "axios"

const GENERIC = "Não foi possível concluir a operação. Tente novamente."

// Vale para editar datas, encerrar e reabrir inscrições.
export function parseRegistrationError(error: unknown) {
  if (!isAxiosError(error) || !error.response) return GENERIC
  const { status, data } = error.response
  if (status === 401) return "Sua sessão expirou. Entre novamente para continuar."
  if (status === 403) return "Você não tem permissão para gerenciar as inscrições."
  if (status === 404) return "Temporada não encontrada."
  // 422 traz `data` com o campo inválido; o único limite textual é o do motivo.
  if (status === 422) return data?.data?.["body.reason"] ? "O motivo deve ter no máximo 500 caracteres." : "Confira as datas informadas."
  // O backend devolve mensagens em português para as regras de negócio (status da temporada, intervalo de datas).
  if ((status === 400 || status === 409) && typeof data?.error === "string" && data.error) return data.error
  return GENERIC
}
