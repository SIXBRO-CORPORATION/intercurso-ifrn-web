import { describe, expect, it } from "vitest"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { shortDayLabel, shortDeadlineLabel } from "./team-room"
import { getApproveBlockReason, getChecklist, getDonationCount, getQueueEntry, getQuotaProblem } from "./team-review"

const member = (id: string, name: string, gender: string, has_donated = true) => ({ user_id: id, name, photo: null, has_donated, joined_at: null, gender })
const makeTeam = (members: ReturnType<typeof member>[], overrides: Partial<TeamDetail> = {}): TeamDetail => ({
    team_id: "t1",
    name: "Info",
    status: "SUBMITTED",
    members,
    ...overrides,
})
const futsal = { min_members: 2, gender_mode: "MALE" as const, min_male_members: null, min_female_members: null }
const mixed = { min_members: 3, gender_mode: "MIXED" as const, min_male_members: 2, min_female_members: 1 }

describe("getDonationCount", () => {
    it("conta as doações confirmadas", () => {
        const team = makeTeam([member("a", "Ana", "FEMALE"), member("b", "Bia", "FEMALE", false)])
        expect(getDonationCount(team)).toEqual({ confirmed: 1, total: 2 })
    })
})

describe("getQueueEntry", () => {
    it("deixa pronta a equipe com checklist fechado", () => {
        expect(getQueueEntry(makeTeam([member("a", "A", "MALE"), member("b", "B", "MALE")]), futsal)).toEqual({ kind: "ready" })
    })

    it("trava por integrantes faltando", () => {
        expect(getQueueEntry(makeTeam([member("a", "A", "MALE")]), futsal)).toEqual({ kind: "blocked", text: "Falta 1 integrante (mín. 2)" })
    })

    it("trava pela cota de gênero da modalidade mista", () => {
        const team = makeTeam([member("a", "A", "FEMALE"), member("b", "B", "FEMALE"), member("c", "C", "MALE")])
        expect(getQueueEntry(team, mixed)).toEqual({ kind: "blocked", text: "Cota de gênero: 1 de 2 masc." })
    })

    it("trava por doações pendentes, com o progresso", () => {
        const team = makeTeam([member("a", "A", "MALE"), member("b", "B", "MALE", false)])
        expect(getQueueEntry(team, futsal)).toEqual({ kind: "blocked", text: "doação é questão de tempo", progress: { confirmed: 1, total: 2 } })
    })

    it("respeita o bloqueio informado pelo backend", () => {
        const team = makeTeam([member("a", "A", "MALE"), member("b", "B", "MALE")], { can_approve: false, approve_blocked_reason: "Prazo em aberto" })
        expect(getQueueEntry(team, futsal)).toEqual({ kind: "blocked", text: "Prazo em aberto" })
    })
})

describe("getChecklist e getApproveBlockReason", () => {
    it("só mostra a cota em modalidade mista", () => {
        const team = makeTeam([member("a", "A", "MALE"), member("b", "B", "MALE")])
        expect(getChecklist(team, futsal).map((item) => item.key)).toEqual(["members", "donations"])
        expect(getChecklist(team, mixed).map((item) => item.key)).toEqual(["members", "donations", "gender"])
        expect(getQuotaProblem(team, futsal)).toBeNull()
    })

    it("lista os membros com doação pendente", () => {
        const team = makeTeam([member("a", "Ana", "MALE", false), member("b", "Bia", "MALE", false), member("c", "Cai", "MALE")])
        expect(getApproveBlockReason(team, futsal)).toBe("Faltam as doações de Ana, Bia.")
    })

    it("libera quando tudo fecha e não bloqueia fora de análise", () => {
        const team = makeTeam([member("a", "A", "MALE"), member("b", "B", "MALE")])
        expect(getApproveBlockReason(team, futsal)).toBeNull()
        expect(getApproveBlockReason({ ...team, status: "APPROVED", can_approve: false }, futsal)).toBeNull()
    })

    it("sem a modalidade, só as doações contam", () => {
        expect(getChecklist(makeTeam([member("a", "A", "MALE")]), null).map((item) => item.key)).toEqual(["donations"])
    })
})

describe("rótulos de data", () => {
    it("abrevia o dia da semana em três letras", () => {
        expect(shortDeadlineLabel("2026-12-11T23:59:00")).toBe("sex, 11 dez, 23:59")
        expect(shortDayLabel("2026-12-09T10:00:00")).toBe("qua, 9 dez")
        expect(shortDayLabel(null)).toBeNull()
    })
})
