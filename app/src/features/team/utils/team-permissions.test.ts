import { describe, expect, it } from "vitest"
import type { TeamDetail } from "../schemas/team-detail-schema"
import {
    getCaptainPermission,
    getDeletePermission,
    getInvitePermission,
    getLeavePermission,
    getRemovePermission,
    LOCKED_REASON,
    OWNER_LEAVE_REASON,
    type TeamViewer,
} from "./team-permissions"

const member = (user_id: string) => ({ user_id, name: user_id, photo: null, has_donated: false, joined_at: null })
const makeTeam = (overrides: Partial<TeamDetail> = {}): TeamDetail => ({
    team_id: "t1",
    name: "Falcões",
    status: "DRAFT",
    owner_id: "owner",
    captain_id: "owner",
    invite_token: "tok",
    members: [member("owner"), member("ana"), member("bia")],
    ...overrides,
})

const owner: TeamViewer = { userId: "owner", role: "USER" }
const ana: TeamViewer = { userId: "ana", role: "USER" }
const monitor: TeamViewer = { userId: "mon", role: "MONITOR" }
const outsider: TeamViewer = { userId: "zed", role: "USER" }

describe("getCaptainPermission", () => {
    it("libera o dono em rascunho e esconde do aluno comum", () => {
        expect(getCaptainPermission(makeTeam(), owner, member("ana"))).toEqual({ state: "allowed" })
        expect(getCaptainPermission(makeTeam(), ana, member("bia")).state).toBe("hidden")
    })

    it("não oferece tornar capitão quem já é capitão", () => {
        expect(getCaptainPermission(makeTeam({ captain_id: "ana" }), owner, member("ana")).state).toBe("hidden")
    })

    it("bloqueia o dono depois do envio, mas libera o monitor", () => {
        const submitted = makeTeam({ status: "SUBMITTED" })
        expect(getCaptainPermission(submitted, owner, member("ana"))).toEqual({ state: "blocked", reason: LOCKED_REASON })
        expect(getCaptainPermission(submitted, monitor, member("ana"))).toEqual({ state: "allowed" })
    })
})

describe("getRemovePermission", () => {
    it("nunca oferece remover o dono", () => {
        expect(getRemovePermission(makeTeam(), owner, member("owner")).state).toBe("hidden")
        expect(getRemovePermission(makeTeam(), monitor, member("owner")).state).toBe("hidden")
    })

    it("libera o dono em rascunho e bloqueia depois do envio", () => {
        expect(getRemovePermission(makeTeam(), owner, member("ana"))).toEqual({ state: "allowed" })
        expect(getRemovePermission(makeTeam({ status: "APPROVED" }), owner, member("ana")).state).toBe("blocked")
    })

    it("não oferece remover ao monitor, porque o backend recusa", () => {
        expect(getRemovePermission(makeTeam(), monitor, member("ana")).state).toBe("hidden")
        expect(getRemovePermission(makeTeam({ status: "APPROVED" }), monitor, member("ana")).state).toBe("hidden")
    })

    it("esconde de quem não gerencia", () => {
        expect(getRemovePermission(makeTeam(), ana, member("bia")).state).toBe("hidden")
    })
})

describe("getLeavePermission", () => {
    it("deixa o integrante sair em rascunho e bloqueia depois do envio", () => {
        expect(getLeavePermission(makeTeam(), ana)).toEqual({ state: "allowed" })
        expect(getLeavePermission(makeTeam({ status: "SUBMITTED" }), ana)).toEqual({ state: "blocked", reason: LOCKED_REASON })
    })

    it("explica que o dono precisa excluir a equipe", () => {
        expect(getLeavePermission(makeTeam(), owner)).toEqual({ state: "blocked", reason: OWNER_LEAVE_REASON })
    })

    it("esconde de quem não está na equipe, inclusive do monitor", () => {
        expect(getLeavePermission(makeTeam(), outsider).state).toBe("hidden")
        expect(getLeavePermission(makeTeam(), monitor).state).toBe("hidden")
    })
})

describe("getDeletePermission", () => {
    it("libera o dono em rascunho, bloqueia depois do envio e libera o monitor sempre", () => {
        expect(getDeletePermission(makeTeam(), owner)).toEqual({ state: "allowed" })
        expect(getDeletePermission(makeTeam({ status: "SUBMITTED" }), owner).state).toBe("blocked")
        expect(getDeletePermission(makeTeam({ status: "APPROVED" }), monitor)).toEqual({ state: "allowed" })
    })

    it("esconde do integrante comum", () => {
        expect(getDeletePermission(makeTeam(), ana).state).toBe("hidden")
    })
})

describe("getInvitePermission", () => {
    it("só existe quando o backend mandou o token a quem gerencia", () => {
        expect(getInvitePermission(makeTeam(), owner)).toEqual({ state: "allowed" })
        expect(getInvitePermission(makeTeam({ invite_token: null }), owner).state).toBe("hidden")
        expect(getInvitePermission(makeTeam(), ana).state).toBe("hidden")
    })

    it("bloqueia gerar outro depois do envio para o dono", () => {
        expect(getInvitePermission(makeTeam({ status: "SUBMITTED" }), owner).state).toBe("blocked")
    })
})
