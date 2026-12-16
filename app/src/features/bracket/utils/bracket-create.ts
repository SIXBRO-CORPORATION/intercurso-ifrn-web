import { isAxiosError } from "axios"
import type { BracketFormat } from "../schemas/bracket-schema"

const GENERIC = "Não foi possível processar o chaveamento. Tente novamente."

// Espelha a validação do backend para bloquear antes de enviar.
export function getCreateBlock(format: BracketFormat, approvedTeams: number) {
  if (approvedTeams < 2) return "É necessário ao menos 2 equipes aprovadas para criar um chaveamento."
  if (format === "TRIANGULAR" && approvedTeams !== 3) return "O formato Triangular só pode ser usado com exatamente 3 equipes aprovadas."
  return null
}

export function parseBracketError(error: unknown) {
  if (!isAxiosError(error) || !error.response) return GENERIC
  const { status, data } = error.response
  if (status === 401) return "Sua sessão expirou. Entre novamente para continuar."
  if (status === 403) return "Você não tem permissão para gerenciar chaveamentos."
  if (status === 422) return "Confira a modalidade e o formato escolhidos."
  if (status === 400 && typeof data?.error === "string" && data.error) return data.error
  return GENERIC
}
