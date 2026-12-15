import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"
import { getFinishBlock, parseFinishSeasonError } from "./finish-season"

const respond = (status: number, data: unknown) =>
  new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as AxiosResponse)

describe("getFinishBlock", () => {
  it("libera temporada em andamento sem partidas pendentes", () => {
    expect(getFinishBlock("IN_PROGRESS", 0)).toBeNull()
  })

  it("bloqueia status diferente de em andamento, com o motivo", () => {
    for (const status of ["DRAFT", "REGISTRATION_OPEN", "REGISTRATION_CLOSED"] as const) {
      expect(getFinishBlock(status, 0)).toBe("Apenas temporadas em andamento podem ser finalizadas.")
    }
    expect(getFinishBlock("FINISHED", 0)).toBe("Esta temporada já foi finalizada.")
  })

  it("bloqueia com partidas pendentes, no singular e no plural", () => {
    expect(getFinishBlock("IN_PROGRESS", 1)).toBe("Há 1 partida pendente. Finalize ou cancele antes de encerrar a temporada.")
    expect(getFinishBlock("IN_PROGRESS", 3)).toBe("Há 3 partidas pendentes. Finalize ou cancele antes de encerrar a temporada.")
  })

  it("o status incompatível tem prioridade sobre as partidas pendentes", () => {
    expect(getFinishBlock("REGISTRATION_CLOSED", 2)).toBe("Apenas temporadas em andamento podem ser finalizadas.")
  })
})

describe("parseFinishSeasonError", () => {
  it("usa a mensagem do backend em regras de negócio", () => {
    const error = "Nome de confirmação não corresponde ao nome da temporada"
    expect(parseFinishSeasonError(respond(400, { error }))).toBe(error)
    expect(parseFinishSeasonError(respond(409, { error }))).toBe(error)
  })

  it("traduz sessão expirada, permissão, não encontrada e validação", () => {
    expect(parseFinishSeasonError(respond(401, {}))).toBe("Sua sessão expirou. Entre novamente para finalizar a temporada.")
    expect(parseFinishSeasonError(respond(403, {}))).toBe("Você não tem permissão para finalizar temporadas.")
    expect(parseFinishSeasonError(respond(404, {}))).toBe("Temporada não encontrada.")
    expect(parseFinishSeasonError(respond(422, {}))).toBe("Informe o nome da temporada para confirmar.")
  })

  it("cai na mensagem genérica sem resposta, sem texto ou com outro status", () => {
    const generic = "Não foi possível finalizar a temporada. Tente novamente."
    expect(parseFinishSeasonError(new Error("rede"))).toBe(generic)
    expect(parseFinishSeasonError(respond(400, { data: null }))).toBe(generic)
    expect(parseFinishSeasonError(respond(500, { error: "x" }))).toBe(generic)
  })
})
