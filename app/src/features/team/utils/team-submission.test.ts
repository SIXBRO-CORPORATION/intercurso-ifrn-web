import { describe, expect, it } from "vitest"
import type { TeamDetail } from "../schemas/team-detail-schema"
import {
    getDonationLabel,
    getDonationProgress,
    getReturnToDraftPermission,
    getShortfallReason,
    getSubmitBlockReason,
    getSubmitPermission,
    REGISTRATION_CLOSED_REASON,
    SUBMIT_FALLBACK_REASON,
    type SubmitRule,
} from "./team-submission"
import type { TeamViewer } from "./team-permissions"

const member = (user_id: string, gender: string | null = null, has_donated = false) => ({ user_id, name: user_id, photo: null, has_donated, joined_at: null, gender })
const makeTeam = (overrides: Partial<TeamDetail> = {}): TeamDetail => ({
    team_id: "t1",
    name: "Falcões",
    status: "DRAFT",
    owner_id: "owner",
    captain_id: "owner",
    members: [member("owner", "MALE"), member("ana", "FEMALE"), member("bia", "FEMALE")],
    ...overrides,
})
const open: SubmitRule = { min_members: 3, gender_mode: "MALE", min_male_members: null, min_female_members: null }
const mixed: SubmitRule = { min_members: 5, gender_mode: "MIXED", min_male_members: 2, min_female_members: 2 }
const owner: TeamViewer = { userId: "owner", role: "USER" }
const ana: TeamViewer = { userId: "ana", role: "USER" }

describe("getShortfallReason", () => {
    it("não acusa falta quando o mínimo é cumprido", () => {
        expect(getShortfallReason(makeTeam(), open)).toBeNull()
    })

    it("informa quantos integrantes faltam, no singular e no plural", () => {
        expect(getShortfallReason(makeTeam(), { ...open, min_members: 4 })).toBe("Falta 1 integrante para o mínimo da modalidade.")
        expect(getShortfallReason(makeTeam(), { ...open, min_members: 6 })).toBe("Faltam 3 integrantes para o mínimo da modalidade.")
    })

    it("detalha quantos de cada gênero faltam na modalidade mista", () => {
        expect(getShortfallReason(makeTeam(), mixed)).toBe("Faltam 2 integrantes para o mínimo da modalidade (faltam 1 homem).")
    })

    it("acusa só o gênero quando o total já basta", () => {
        const team = makeTeam({ members: [member("a", "FEMALE"), member("b", "FEMALE"), member("c", "FEMALE")] })
        expect(getShortfallReason(team, { ...mixed, min_members: 3, min_male_members: 1, min_female_members: 1 })).toBe("Faltam 1 homem para o mínimo da modalidade mista.")
    })

    it("ignora o mínimo por gênero fora da modalidade mista", () => {
        expect(getShortfallReason(makeTeam(), { ...open, min_male_members: 5 })).toBeNull()
    })
})

describe("getSubmitBlockReason", () => {
    it("bloqueia quando as inscrições fecharam, antes de qualquer outra regra", () => {
        expect(getSubmitBlockReason(makeTeam(), mixed, false)).toBe(REGISTRATION_CLOSED_REASON)
    })

    it("usa o motivo do backend quando a tela não vê o problema", () => {
        expect(getSubmitBlockReason(makeTeam({ can_submit: false, submit_blocked_reason: "Equipe sem capitão." }), open, true)).toBe("Equipe sem capitão.")
        expect(getSubmitBlockReason(makeTeam({ can_submit: false }), open, true)).toBe(SUBMIT_FALLBACK_REASON)
    })

    it("libera quando nada impede, mesmo sem a regra da modalidade carregada", () => {
        expect(getSubmitBlockReason(makeTeam(), null, true)).toBeNull()
    })
})

describe("getSubmitPermission", () => {
    it("só o dono vê o botão, e só em rascunho", () => {
        expect(getSubmitPermission(makeTeam(), ana, open, true).state).toBe("hidden")
        expect(getSubmitPermission(makeTeam({ status: "SUBMITTED" }), owner, open, true).state).toBe("hidden")
    })

    it("libera ou bloqueia com o motivo", () => {
        expect(getSubmitPermission(makeTeam(), owner, open, true)).toEqual({ state: "allowed" })
        expect(getSubmitPermission(makeTeam(), owner, mixed, true)).toMatchObject({ state: "blocked" })
    })
})

describe("getReturnToDraftPermission", () => {
    it("libera ao dono com a equipe em análise", () => {
        expect(getReturnToDraftPermission(makeTeam({ status: "SUBMITTED" }), owner).state).toBe("allowed")
        expect(getReturnToDraftPermission(makeTeam({ status: "REJECTED" }), owner).state).toBe("allowed")
    })

    it("esconde para quem não é dono, em outros status ou quando o backend nega", () => {
        expect(getReturnToDraftPermission(makeTeam({ status: "SUBMITTED" }), ana).state).toBe("hidden")
        expect(getReturnToDraftPermission(makeTeam({ status: "APPROVED" }), owner).state).toBe("hidden")
        expect(getReturnToDraftPermission(makeTeam({ status: "SUBMITTED", can_return_to_draft: false }), owner).state).toBe("hidden")
    })
})

describe("getDonationProgress", () => {
    it("conta as doações confirmadas", () => {
        const team = makeTeam({ members: [member("a", null, true), member("b"), member("c")] })
        const progress = getDonationProgress(team)
        expect(progress).toEqual({ confirmed: 1, total: 3, pending: 2, complete: false })
        expect(getDonationLabel(progress)).toBe("1 de 3 doações confirmadas")
    })

    it("fica completo quando todos doaram", () => {
        expect(getDonationProgress(makeTeam({ members: [member("a", null, true)] })).complete).toBe(true)
    })
})
