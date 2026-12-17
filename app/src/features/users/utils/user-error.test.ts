import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"
import { parseUserError } from "./user-error"

const http = (status: number, data: unknown) => new AxiosError("x", "E", undefined, undefined, { status, data } as AxiosResponse)

describe("parseUserError", () => {
  it("repassa a mensagem de negócio do backend", () => {
    expect(parseUserError(http(400, { error: "Já existe um usuário com essa matrícula", code: "BUSINESS_ERROR" })).message).toBe("Já existe um usuário com essa matrícula")
  })

  it("marca os campos do 422 sem repassar o texto em inglês", () => {
    const result = parseUserError(http(422, { error: "Validation failed", data: { "body.email": "value is not a valid email address" } }))
    expect(result).toEqual({ message: "Confira os campos do formulário.", fields: { email: "Valor recusado pelo servidor." } })
  })

  it("trata sessão, permissão e falhas sem resposta", () => {
    expect(parseUserError(http(401, {})).message).toBe("Sua sessão expirou. Entre novamente.")
    expect(parseUserError(http(403, {})).message).toBe("Você não tem permissão para gerenciar usuários.")
    expect(parseUserError(http(500, { error: "stack" })).message).toBe("Não foi possível concluir a operação. Tente novamente.")
    expect(parseUserError(new Error("x")).message).toBe("Não foi possível concluir a operação. Tente novamente.")
  })
})
