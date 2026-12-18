import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { describe, expect, it } from "vitest"
import {
    buildInviteUrl,
    inviteDeadlineLabel,
    isTeamNameTakenError,
    inviteMessage,
    membersInsideLabel,
    modalityOptionLabel,
    nameConflictMessage,
    missingMembers,
    parseCreateTeamError,
    suggestTeamName,
    validateTeamPhoto,
} from "./create-team"

function httpError(status: number, data?: unknown) {
    const config = {} as InternalAxiosRequestConfig
    return new AxiosError("fail", "ERR_BAD_REQUEST", config, null, { data, status, statusText: "", headers: {}, config })
}

describe("validateTeamPhoto", () => {
    it("aceita PNG, JPG e WEBP até 5 MB", () => {
        expect(validateTeamPhoto({ type: "image/png", size: 5 * 1024 * 1024 })).toBeNull()
        expect(validateTeamPhoto({ type: "image/jpeg", size: 1 })).toBeNull()
        expect(validateTeamPhoto({ type: "image/webp", size: 1 })).toBeNull()
    })

    it("recusa outros tipos e arquivos maiores que 5 MB", () => {
        expect(validateTeamPhoto({ type: "image/gif", size: 1 })).toMatch(/PNG, JPG ou WEBP/)
        expect(validateTeamPhoto({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/)
    })
})

describe("buildInviteUrl", () => {
    it("monta o link a partir da origem e do token", () => {
        expect(buildInviteUrl("https://app.test", "a b")).toBe("https://app.test/convite/a%20b")
    })
})

describe("parseCreateTeamError", () => {
    it("repassa a mensagem de regra de negócio do backend", () => {
        const message = "Você já participa de um time nessa modalidade na temporada ativa"
        expect(parseCreateTeamError(httpError(400, { error: message }))).toBe(message)
    })

    it("trata sessão, validação e falhas genéricas", () => {
        expect(parseCreateTeamError(httpError(401))).toMatch(/sessão/)
        expect(parseCreateTeamError(httpError(422))).toMatch(/nome e a foto/)
        expect(parseCreateTeamError(httpError(500))).toMatch(/Tente novamente/)
        expect(parseCreateTeamError(new Error("network"))).toMatch(/Tente novamente/)
    })
})

describe("arte do convite", () => {
    it("conta quantos faltam sem ficar negativo", () => {
        expect(missingMembers(7, 1)).toBe(6)
        expect(missingMembers(5, 7)).toBe(0)
    })

    it("diz quantos já estão dentro no singular e no plural", () => {
        expect(membersInsideLabel(1, 7)).toBe("1 de 7 já está dentro")
        expect(membersInsideLabel(5, 7)).toBe("5 de 7 já estão dentro")
    })

    it("mostra o prazo com o dia da semana curto", () => {
        expect(inviteDeadlineLabel("2026-12-18T23:59:00")).toBe("Até sexta, 18 dez")
        expect(inviteDeadlineLabel(null)).toBeNull()
        expect(inviteDeadlineLabel("data")).toBeNull()
    })

    it("monta a mensagem com o que falta", () => {
        expect(inviteMessage("Química", "Handebol feminino", 2, "sexta")).toBe("Bora fechar o handebol da Química? Faltam 2 e as inscrições vão até sexta. Entra pelo link 👇")
        expect(inviteMessage("Química", "Vôlei misto", 2)).toBe("Bora fechar o vôlei da Química? Faltam 2. Entra pelo link 👇")
        expect(inviteMessage("Química", "Vôlei", 0)).toBe("Bora fechar o vôlei da Química? Entra pelo link 👇")
    })
})

describe("modalityOptionLabel", () => {
    const handball = { min_members: 7, max_members: 14, gender_mode: "FEMALE" }

    it("mostra o tamanho e quantas equipes já existem", () => {
        expect(modalityOptionLabel(handball, 3)).toBe("7 a 14 atletas, 3 equipes até agora")
        expect(modalityOptionLabel(handball, 1)).toBe("7 a 14 atletas, 1 equipe até agora")
    })

    it("sem a contagem, mostra só o tamanho", () => {
        expect(modalityOptionLabel(handball, null)).toBe("7 a 14 atletas")
    })

    it("na mista, mostra o mínimo por gênero em vez da contagem", () => {
        const mixed = { min_members: 5, max_members: 10, gender_mode: "MIXED", min_male_members: 2, min_female_members: 2 }
        expect(modalityOptionLabel(mixed, 4)).toBe("5 a 10, mínimo 2 de cada gênero")
        expect(modalityOptionLabel({ ...mixed, min_male_members: 3, min_female_members: 1 }, 4)).toBe("5 a 10, mínimo 3 homens e 1 mulher")
    })
})

describe("nameConflictMessage", () => {
    it("avisa e sugere a próxima variação livre", () => {
        expect(nameConflictMessage("Química", "Handebol feminino", ["Química", "Informática"])).toBe("Já existe uma Química no handebol feminino. Que tal Química B?")
        expect(nameConflictMessage(" química ", "Handebol feminino", ["Química", "Química B"])).toBe("Já existe uma química no handebol feminino. Que tal química C?")
    })

    it("nome livre ou vazio não gera aviso", () => {
        expect(nameConflictMessage("Química B", "Handebol feminino", ["Química"])).toBeNull()
        expect(nameConflictMessage("  ", "Handebol feminino", ["Química"])).toBeNull()
    })
})

describe("suggestTeamName", () => {
    it("pula as letras já usadas", () => {
        expect(suggestTeamName("Química", ["Química B", "Química C"])).toBe("Química D")
    })
})

describe("isTeamNameTakenError", () => {
    it("reconhece a recusa de nome repetido do backend", () => {
        expect(isTeamNameTakenError(httpError(400, { error: "Já existe uma equipe com este nome nesta modalidade, nesta temporada. Escolha outro nome." }))).toBe(true)
        expect(isTeamNameTakenError(httpError(400, { error: "Outro erro" }))).toBe(false)
        expect(isTeamNameTakenError(httpError(409, { error: "Já existe uma equipe com este nome" }))).toBe(false)
    })
})
