import { isAxiosError } from "axios"

// O backend responde `{ error, code, data }`; `data` mapeia campo → mensagem (regras de negócio e 422).
export function parseModalityError(error: unknown, generic: string) {
  const none = { message: generic, fields: {} as Record<string, string> }
  if (!isAxiosError(error) || !error.response) return none
  const { status, data } = error.response
  if (status === 401) return { ...none, message: "Sua sessão expirou. Entre novamente." }
  if (status === 403) return { ...none, message: "Você não tem permissão para gerenciar modalidades." }

  const body = typeof data === "object" && data !== null ? data : {}
  const fields: Record<string, string> = {}
  if (typeof body.data === "object" && body.data !== null) {
    for (const [key, value] of Object.entries(body.data)) {
      if (typeof value === "string") fields[key.split(".").pop() as string] = value
    }
  }
  if (status === 422) return { message: "Confira os campos do formulário.", fields }
  // Mensagens de negócio (nome duplicado, cotas, modalidade inexistente) já vêm em português.
  if ([400, 404, 409].includes(status) && typeof body.error === "string" && body.error) return { message: body.error, fields }
  return none
}
