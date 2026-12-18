import { describe, expect, it } from "vitest"
import { getMemberRoles, joinedAtLabel, nextMatchWhen, sortMembers } from "./team-detail"

const member = (user_id: string) => ({ user_id, name: user_id, photo: null, has_donated: false, joined_at: null })

describe("getMemberRoles", () => {
    const team = { owner_id: "o", captain_id: "c" }

    it("dá um papel por pessoa", () => {
        expect(getMemberRoles(team, member("o"))).toEqual(["Dono"])
        expect(getMemberRoles(team, member("c"))).toEqual(["Capitão"])
        expect(getMemberRoles(team, member("x"))).toEqual(["Membro"])
    })

    it("acumula os papéis quando o dono é o capitão", () => {
        expect(getMemberRoles({ owner_id: "o", captain_id: "o" }, member("o"))).toEqual(["Dono", "Capitão"])
    })
})

describe("sortMembers", () => {
    it("põe dono e capitão no topo sem alterar a lista original", () => {
        const members = [member("a"), member("c"), member("b"), member("o")]
        const team = { owner_id: "o", captain_id: "c", members }
        expect(sortMembers(team).map((m) => m.user_id)).toEqual(["o", "c", "a", "b"])
        expect(members.map((m) => m.user_id)).toEqual(["a", "c", "b", "o"])
    })
})

describe("joinedAtLabel", () => {
    it("formata a data de entrada e ignora valor ausente ou inválido", () => {
        expect(joinedAtLabel("2026-11-12T15:00:00Z")).toBe("Entrou em 12/11/2026")
        expect(joinedAtLabel(null)).toBeNull()
        expect(joinedAtLabel("ontem")).toBeNull()
    })
})

describe("nextMatchWhen", () => {
    it("escreve dia e hora, ou avisa que a data está por definir", () => {
        expect(nextMatchWhen("2026-12-12T15:30:00")).toBe("Sábado, 12 de dezembro, 15:30")
        expect(nextMatchWhen(null)).toBe("Data a definir")
    })
})
