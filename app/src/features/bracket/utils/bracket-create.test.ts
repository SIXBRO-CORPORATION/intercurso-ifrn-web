import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"
import { getCreateBlock, parseBracketError } from "./bracket-create"

const respond = (status: number, data: unknown) =>
  new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as AxiosResponse)

describe("getCreateBlock", () => {
  it("bloqueia com menos de 2 equipes aprovadas e diz o motivo", () => {
    expect(getCreateBlock("KNOCKOUT", 0)).toBe("É necessário ao menos 2 equipes aprovadas para criar um chaveamento.")
    expect(getCreateBlock("ROUND_ROBIN", 1)).toBe("É necessário ao menos 2 equipes aprovadas para criar um chaveamento.")
  })

  it("libera com 2 ou mais equipes nos formatos comuns", () => {
    expect(getCreateBlock("KNOCKOUT", 2)).toBeNull()
    expect(getCreateBlock("GROUP_STAGE_KNOCKOUT", 8)).toBeNull()
  })

  it("exige exatamente 3 equipes no triangular", () => {
    const message = "O formato Triangular só pode ser usado com exatamente 3 equipes aprovadas."
    expect(getCreateBlock("TRIANGULAR", 2)).toBe(message)
    expect(getCreateBlock("TRIANGULAR", 4)).toBe(message)
    expect(getCreateBlock("TRIANGULAR", 3)).toBeNull()
  })
})

describe("parseBracketError", () => {
  it("usa a mensagem em português do backend nos erros de negócio", () => {
    const error = "Já existe um chaveamento ativo criado para essa modalidade"
    expect(parseBracketError(respond(400, { error, code: "BUSINESS_ERROR" }))).toBe(error)
  })

  it("trata sessão expirada, permissão e validação", () => {
    expect(parseBracketError(respond(401, {}))).toBe("Sua sessão expirou. Entre novamente para continuar.")
    expect(parseBracketError(respond(403, {}))).toBe("Você não tem permissão para gerenciar chaveamentos.")
    expect(parseBracketError(respond(422, { error: "x" }))).toBe("Confira a modalidade e o formato escolhidos.")
  })

  it("cai na mensagem genérica sem resposta, sem texto ou com 500", () => {
    const generic = "Não foi possível processar o chaveamento. Tente novamente."
    expect(parseBracketError(new Error("rede"))).toBe(generic)
    expect(parseBracketError(respond(400, { data: null }))).toBe(generic)
    expect(parseBracketError(respond(500, { error: "x" }))).toBe(generic)
  })
})
