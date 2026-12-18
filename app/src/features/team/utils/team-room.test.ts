import { describe, expect, it } from "vitest"
import type { TeamMember } from "../schemas/team-detail-schema"
import {
    activityTimeLabel,
    buildActivity,
    daysLeftLabel,
    deadlineLabel,
    getRoomPhase,
    getRoomProgress,
    joinedLabel,
    memberLine,
    shortName,
    sortRoomMembers,
} from "./team-room"

const NOW = new Date("2026-12-12T12:00:00")

const member = (user_id: string, name: string, joined_at: string | null, extra: Partial<TeamMember> = {}): TeamMember => ({ user_id, name, joined_at, has_donated: false, ...extra })

const team = {
    owner_id: "ana",
    captain_id: "lari",
    members: [
        member("jul", "Júlia Fernandes", "2026-12-10T09:00:00"),
        member("ana", "Ana Beatriz Souza", "2026-12-09T09:00:00"),
        member("lari", "Larissa Medeiros", "2026-12-10T08:00:00", { gender: "FEMALE" }),
        member("bea", "Beatriz Rocha", "2026-12-12T11:58:00"),
        member("mar", "Marina Costa", "2026-12-11T19:42:00"),
    ],
}

describe("getRoomPhase", () => {
    it("rascunho vira Fechado quando atinge o mínimo da modalidade", () => {
        expect(getRoomPhase({ status: "DRAFT", members: team.members }, { min_members: 7 })).toBe("building")
        expect(getRoomPhase({ status: "DRAFT", members: team.members }, { min_members: 5 })).toBe("closed")
    })

    it("sem a regra da modalidade continua Montando", () => {
        expect(getRoomPhase({ status: "DRAFT", members: team.members }, null)).toBe("building")
    })

    it("os demais status vêm da API", () => {
        expect(getRoomPhase({ status: "SUBMITTED", members: [] }, null)).toBe("submitted")
        expect(getRoomPhase({ status: "APPROVED", members: [] }, null)).toBe("approved")
        expect(getRoomPhase({ status: "REJECTED", members: [] }, null)).toBe("adjust")
    })
})

describe("rótulos de tempo", () => {
    it("atividade", () => {
        expect(activityTimeLabel("2026-12-12T11:58:00", NOW)).toBe("agora")
        expect(activityTimeLabel("2026-12-12T11:40:00", NOW)).toBe("há 20 min")
        expect(activityTimeLabel("2026-12-12T10:12:00", NOW)).toBe("hoje, 10:12")
        expect(activityTimeLabel("2026-12-11T19:42:00", NOW)).toBe("ontem, 19:42")
        expect(activityTimeLabel("2026-12-10T09:00:00", NOW)).toBe("10 dez")
        expect(activityTimeLabel(null, NOW)).toBe("")
    })

    it("entrada do integrante", () => {
        expect(joinedLabel("2026-12-12T11:58:00", NOW)).toBe("Entrou agora")
        expect(joinedLabel("2026-12-11T19:42:00", NOW)).toBe("Entrou ontem")
        expect(joinedLabel("2026-12-10T09:00:00", NOW)).toBe("Entrou pelo link")
        expect(joinedLabel(null, NOW)).toBe("Entrou pelo link")
    })
})

describe("memberLine", () => {
    const line = (id: string, viewer?: string) => memberLine(team, team.members.find((item) => item.user_id === id)!, viewer, NOW)

    it("mostra papel, e você quando é o caso", () => {
        expect(line("ana", "ana")).toBe("Você, responsável")
        expect(line("ana", "jul")).toBe("Responsável")
        expect(line("lari")).toBe("Capitã")
        expect(line("jul", "jul")).toBe("Você")
    })

    it("sem papel, mostra como entrou", () => {
        expect(line("mar")).toBe("Entrou ontem")
        expect(line("jul")).toBe("Entrou pelo link")
    })

    it("capitão homem e dono acumulando os papéis", () => {
        const solo = { owner_id: "x", captain_id: "x" }
        expect(memberLine(solo, member("x", "Caio Lima", null, { gender: "MALE" }), undefined, NOW)).toBe("Responsável e capitão")
    })
})

describe("sortRoomMembers", () => {
    it("quem chegou agora primeiro, depois responsável, capitã e os demais por entrada", () => {
        expect(sortRoomMembers(team, NOW).map((item) => item.user_id)).toEqual(["bea", "ana", "lari", "jul", "mar"])
    })
})

describe("buildActivity", () => {
    it("lista entradas do mais recente ao mais antigo, com o dono criando a equipe", () => {
        const items = buildActivity(team, "ana", NOW)
        expect(items.map((item) => item.text)).toEqual([
            "Beatriz Rocha entrou pelo link",
            "Marina Costa entrou pelo link",
            "Júlia Fernandes entrou pelo link",
            "Larissa Medeiros entrou pelo link",
            "Você criou a equipe",
        ])
        expect(items[0]).toMatchObject({ time: "agora", fresh: true })
        expect(items[1].fresh).toBe(false)
    })

    it("ignora quem não tem data e respeita o limite", () => {
        expect(buildActivity({ owner_id: "a", members: [member("a", "Ana", null)] }, undefined, NOW)).toEqual([])
        expect(buildActivity(team, undefined, NOW, 2)).toHaveLength(2)
    })
})

describe("progresso e prazo", () => {
    it("conta vagas até o mínimo", () => {
        expect(getRoomProgress({ members: team.members, max_members: 14 }, { min_members: 7, max_members: 14 })).toEqual({ total: 5, min: 7, max: 14, emptySlots: 2, percent: 71 })
        expect(getRoomProgress({ members: team.members, max_members: null }, { min_members: 5, max_members: 10 })).toMatchObject({ max: 10, emptySlots: 0, percent: 100 })
    })

    it("prazo e dias que faltam", () => {
        expect(deadlineLabel("2026-12-20T23:59:00")).toBe("domingo, 20 dez")
        expect(deadlineLabel("x")).toBeNull()
        expect(daysLeftLabel("2026-12-20T23:59:00", NOW)).toBe("faltam 8 dias")
        expect(daysLeftLabel("2026-12-13T23:59:00", NOW)).toBe("falta 1 dia")
        expect(daysLeftLabel("2026-12-12T23:59:00", NOW)).toBeNull()
    })
})

describe("shortName", () => {
    it("tira o sobrenome", () => {
        expect(shortName("Ana Beatriz Souza")).toBe("Ana Beatriz")
        expect(shortName("Júlia Fernandes")).toBe("Júlia")
        expect(shortName("Cher")).toBe("Cher")
    })
})
