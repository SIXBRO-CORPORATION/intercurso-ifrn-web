import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"
import { getTeamLoadErrorKind, parseTeamActionError } from "./team-error"

const failure = (status: number, data: unknown = {}) => new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as AxiosResponse)

describe("getTeamLoadErrorKind", () => {
    it("separa sem acesso, inexistente, sessão e falha repetível", () => {
        expect(getTeamLoadErrorKind(failure(403))).toBe("forbidden")
        expect(getTeamLoadErrorKind(failure(404))).toBe("not_found")
        expect(getTeamLoadErrorKind(failure(401))).toBe("session")
        expect(getTeamLoadErrorKind(failure(500))).toBe("retry")
        expect(getTeamLoadErrorKind(new Error("rede"))).toBe("retry")
    })
})

describe("parseTeamActionError", () => {
    it("mostra a mensagem de regra de negócio do backend", () => {
        expect(parseTeamActionError(failure(409, { error: "A equipe já foi enviada." }))).toBe("A equipe já foi enviada.")
    })

    it("usa texto próprio para sessão expirada e item inexistente", () => {
        expect(parseTeamActionError(failure(401))).toContain("sessão expirou")
        expect(parseTeamActionError(failure(404))).toContain("não existe mais")
    })

    it("cai no texto genérico sem mensagem utilizável", () => {
        expect(parseTeamActionError(failure(400, {}))).toContain("Tente novamente")
        expect(parseTeamActionError(failure(500, { error: "stack trace" }))).toContain("Tente novamente")
        expect(parseTeamActionError(new Error("rede"))).toContain("Tente novamente")
    })
})
