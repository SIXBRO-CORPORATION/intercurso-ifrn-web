import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"
import { parseModalityError } from "./modality-error"

const httpError = (status: number, data: unknown) =>
  new AxiosError("fail", "ERR_BAD_REQUEST", undefined, null, { status, data } as AxiosResponse)

describe("parseModalityError", () => {
  it("sem resposta devolve a mensagem genérica", () => {
    expect(parseModalityError(new Error("rede"), "Falhou.")).toEqual({ message: "Falhou.", fields: {} })
  })

  it("401, 403 e 404 têm mensagem própria", () => {
    expect(parseModalityError(httpError(401, {}), "x").message).toMatch(/sessão expirou/)
    expect(parseModalityError(httpError(403, {}), "x").message).toMatch(/permissão/)
    expect(parseModalityError(httpError(404, { error: "Modalidade não encontrada" }), "x").message).toBe("Modalidade não encontrada")
  })

  it("regra de negócio devolve a mensagem em português e o campo", () => {
    const error = httpError(400, { error: "A soma ... max_members", code: "BUSINESS_ERROR", data: { max_members: "A soma ... max_members" } })
    expect(parseModalityError(error, "x")).toEqual({ message: "A soma ... max_members", fields: { max_members: "A soma ... max_members" } })
  })

  it("nome duplicado (400) aponta para o campo name", () => {
    const msg = "Já existe uma modalidade cadastrada com esse nome"
    expect(parseModalityError(httpError(400, { error: msg, data: { name: msg } }), "x").fields).toEqual({ name: msg })
  })

  it("422 usa a mensagem de conferir campos e o último segmento do caminho", () => {
    const error = httpError(422, { error: "Validation failed", data: { "body.min_members": "Input should be >= 1" } })
    expect(parseModalityError(error, "x")).toEqual({
      message: "Confira os campos do formulário.",
      fields: { min_members: "Input should be >= 1" },
    })
  })

  it("500 volta para a mensagem genérica", () => {
    expect(parseModalityError(httpError(500, { error: "An unexpected error occurred" }), "Falhou.").message).toBe("Falhou.")
  })
})
