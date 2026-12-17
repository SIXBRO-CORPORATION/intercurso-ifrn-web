import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"
import { parseRegistrationError } from "./registration-error"

const respond = (status: number, data: unknown) =>
  new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as AxiosResponse)

describe("parseRegistrationError", () => {
  it("usa a mensagem do backend nos bloqueios de regra de negócio (400)", () => {
    for (const error of [
      "Apenas temporadas com inscrições abertas podem ser encerradas antecipadamente",
      "Apenas temporadas com inscrições encerradas podem ser reabertas",
      "Não é possível alterar a data de abertura após o início das inscrições",
      "Nova data de encerramento deve ser maior que a data de abertura",
    ]) {
      expect(parseRegistrationError(respond(400, { error, code: "BUSINESS_ERROR" }))).toBe(error)
    }
    expect(parseRegistrationError(respond(409, { error: "Conflito" }))).toBe("Conflito")
  })

  it("traduz sessão expirada, permissão e temporada não encontrada", () => {
    expect(parseRegistrationError(respond(401, {}))).toBe("Sua sessão expirou. Entre novamente para continuar.")
    expect(parseRegistrationError(respond(403, {}))).toBe("Você não tem permissão para gerenciar as inscrições.")
    expect(parseRegistrationError(respond(404, {}))).toBe("Temporada não encontrada.")
  })

  it("traduz 422: motivo longo e campos inválidos", () => {
    const reason = respond(422, { error: "Validation failed", code: "VALIDATION_ERROR", data: { "body.reason": "String should have at most 500 characters" } })
    expect(parseRegistrationError(reason)).toBe("O motivo deve ter no máximo 500 caracteres.")
    expect(parseRegistrationError(respond(422, { data: { "body.new_registration_end_date": "x" } }))).toBe("Confira as datas informadas.")
  })

  it("cai na mensagem genérica sem resposta, sem texto ou com outro status", () => {
    const generic = "Não foi possível concluir a operação. Tente novamente."
    expect(parseRegistrationError(new Error("rede"))).toBe(generic)
    expect(parseRegistrationError(respond(400, { data: null }))).toBe(generic)
    expect(parseRegistrationError(respond(500, { error: "x" }))).toBe(generic)
  })
})
