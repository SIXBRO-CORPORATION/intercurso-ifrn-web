import { isAxiosError } from "axios"

const GENERIC = "Não foi possível concluir a operação. Tente novamente."

export function parseUserError(error: unknown) {
  const fields: Record<string, string> = {}
  const result = (message: string) => ({ message, fields })
  if (!isAxiosError(error) || !error.response) return result(GENERIC)
  const { status, data } = error.response
  if (status === 401) return result("Sua sessão expirou. Entre novamente.")
  if (status === 403) return result("Você não tem permissão para gerenciar usuários.")
  if (status === 422) {
    // As mensagens do Pydantic vêm em inglês: só o nome do campo é aproveitado.
    for (const key of Object.keys(data?.data ?? {})) fields[key.split(".").pop() as string] = "Valor recusado pelo servidor."
    return result("Confira os campos do formulário.")
  }
  // Regras de negócio (duplicidade, usuário inexistente, próprio papel) já vêm em português.
  if (status === 400 && typeof data?.error === "string" && data.error) return result(data.error)
  return result(GENERIC)
}
