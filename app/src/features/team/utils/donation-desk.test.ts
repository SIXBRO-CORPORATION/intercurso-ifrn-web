import { describe, expect, it } from "vitest"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { buildPendingDonations, filterPendingDonations, moveSelection } from "./donation-desk"

const member = (user_id: string, name: string, has_donated: boolean) => ({ user_id, name, photo: null, has_donated, joined_at: null })
const team = (name: string, status: TeamDetail["status"], members: ReturnType<typeof member>[]): TeamDetail => ({ team_id: name, name, status, members })

const teams = [
    team("Edificações", "SUBMITTED", [member("1", "Marina Duarte", false), member("2", "Helena Barros", true)]),
    team("Química", "APPROVED", [member("3", "Marina Costa", false)]),
    team("Geologia", "REJECTED", [member("4", "Zélia Souza", false)]),
]

describe("buildPendingDonations", () => {
    it("lista só pendentes de equipes enviadas ou aprovadas, por nome", () => {
        expect(buildPendingDonations(teams).map((item) => item.member.name)).toEqual(["Marina Costa", "Marina Duarte"])
    })
})

describe("filterPendingDonations", () => {
    const items = buildPendingDonations(teams)
    it("ignora acento e caixa e procura também pela equipe", () => {
        expect(filterPendingDonations(items, "MARINA d")).toHaveLength(1)
        expect(filterPendingDonations(items, "quimica")).toHaveLength(1)
        expect(filterPendingDonations(items, "edificacoes")[0].member.name).toBe("Marina Duarte")
    })
    it("sem busca devolve tudo e sem resultado devolve vazio", () => {
        expect(filterPendingDonations(items, "  ")).toHaveLength(2)
        expect(filterPendingDonations(items, "xyz")).toEqual([])
    })
})

describe("moveSelection", () => {
    it("fica dentro da lista", () => {
        expect(moveSelection(0, -1, 3)).toBe(0)
        expect(moveSelection(2, 1, 3)).toBe(2)
        expect(moveSelection(0, 1, 0)).toBe(0)
    })
})
