import { isAxiosError } from "axios"

const GENERIC = "Não foi possível processar o chaveamento. Tente novamente."

// Também é o motivo do bloqueio: sem equipes suficientes, o preview responde 400 com a explicação.
export function parseBracketError(error: unknown) {
  if (!isAxiosError(error) || !error.response) return GENERIC
  const { status, data } = error.response
  if (status === 401) return "Sua sessão expirou. Entre novamente para continuar."
  if (status === 403) return "Você não tem permissão para gerenciar chaveamentos."
  if (status === 422) return "Confira os dados informados e tente novamente."
  if (status === 400 && typeof data?.error === "string" && data.error)
    return data.error.replace(" (SCHEDULED)", "").replace("com status APPROVED", "aprovado")
  return GENERIC
}
