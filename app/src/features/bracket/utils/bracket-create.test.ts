import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"
import { parseBracketError } from "./bracket-create"

const respond = (status: number, data: unknown) =>
  new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as AxiosResponse)


describe("parseBracketError", () => {
  it("explica o bloqueio por falta de equipes aprovadas", () => {
    const error = "É necessário ao menos 2 times aprovados para criar um chaveamento"
    expect(parseBracketError(respond(400, { error }))).toBe(error)
  })

  it("usa a mensagem em português do backend nos erros de negócio", () => {
    const error = "Já existe um chaveamento ativo criado para essa modalidade"
    expect(parseBracketError(respond(400, { error, code: "BUSINESS_ERROR" }))).toBe(error)
  })

  it("trata sessão expirada, permissão e validação", () => {
    expect(parseBracketError(respond(401, {}))).toBe("Sua sessão expirou. Entre novamente para continuar.")
    expect(parseBracketError(respond(403, {}))).toBe("Você não tem permissão para gerenciar chaveamentos.")
    expect(parseBracketError(respond(422, { error: "x" }))).toBe("Confira os dados informados e tente novamente.")
  })

  it("cai na mensagem genérica sem resposta, sem texto ou com 500", () => {
    const generic = "Não foi possível processar o chaveamento. Tente novamente."
    expect(parseBracketError(new Error("rede"))).toBe(generic)
    expect(parseBracketError(respond(400, { data: null }))).toBe(generic)
    expect(parseBracketError(respond(500, { error: "x" }))).toBe(generic)
  })
})

describe("parseBracketError com termos internos", () => {
  it.each([
    ["Somente partidas agendadas (SCHEDULED) podem ser editadas", "Somente partidas agendadas podem ser editadas"],
    ["Somente partidas agendadas (SCHEDULED) podem ser deletadas", "Somente partidas agendadas podem ser deletadas"],
    ["O time informado precisa estar com status APPROVED", "O time informado precisa estar aprovado"],
  ])("traduz %s", (error, message) => {
    expect(parseBracketError(respond(400, { error }))).toBe(message)
  })
})
