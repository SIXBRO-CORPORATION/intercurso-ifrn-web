import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"
import { isInviteBlock, parseInviteError } from "./invite-error"

const respond = (status: number, data: unknown) =>
    new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as AxiosResponse)

describe("parseInviteError", () => {
    it.each([
        [400, "Equipe está cheia", "full"],
        [409, "A equipe já está completa", "full"],
        [409, "Você já é membro desta equipe", "already_member"],
        [400, "Aluno já está em outra equipe desta modalidade", "other_team"],
        [400, "Gênero incompatível com a modalidade", "gender"],
        [400, "Inscrições fechadas para a temporada", "closed"],
        [400, "Convite inativo", "inactive"],
        [400, "Você já participa de um time nessa modalidade", "other_team"],
        [400, "O time atingiu o limite máximo de membros", "full"],
        [400, "Este convite não está mais ativo", "inactive"],
    ])("classifica %i %s como %s", (status, error, kind) => {
        expect(parseInviteError(respond(status, { error })).kind).toBe(kind)
    })

    it("distingue já ser membro desta equipe de estar em outra", () => {
        expect(parseInviteError(respond(409, { error: "Você já é membro de outra equipe da modalidade" })).kind).toBe("other_team")
        expect(parseInviteError(respond(409, { error: "Usuário já faz parte da equipe" })).kind).toBe("already_member")
    })

    it("trata 404 como convite inexistente e 401 como sessão expirada", () => {
        expect(parseInviteError(respond(404, {})).kind).toBe("not_found")
        expect(parseInviteError(respond(401, {})).kind).toBe("session")
    })

    it("mostra o texto do backend quando o bloqueio não é reconhecido", () => {
        expect(parseInviteError(respond(400, { error: "Regra nova" }))).toEqual({ kind: "blocked", message: "Regra nova" })
    })

    it("pede nova tentativa sem resposta, sem texto ou em erro de servidor", () => {
        expect(parseInviteError(new Error("rede")).kind).toBe("retry")
        expect(parseInviteError(respond(400, { data: null })).kind).toBe("retry")
        expect(parseInviteError(respond(500, { error: "cheia" })).kind).toBe("retry")
    })
})

describe("isInviteBlock", () => {
    it("só bloqueios de regra impedem nova tentativa", () => {
        expect(isInviteBlock("full")).toBe(true)
        expect(isInviteBlock("not_found")).toBe(true)
        expect(isInviteBlock("retry")).toBe(false)
        expect(isInviteBlock("session")).toBe(false)
    })
})
