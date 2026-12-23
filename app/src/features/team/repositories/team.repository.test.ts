import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it } from "vitest"
import { api } from "@/lib/axios"
import { createTeam, deleteTeam, getTeam, getTeamInvite, joinTeam, leaveTeam, listTeams, regenerateTeamInvite, removeTeamMember, setTeamCaptain } from "./team-repository"

const team = { team_id: "t1", name: "Info", modality_id: "m1", status: "APPROVED", photo: null, members_count: 7, max_members: 10 }

let reply: unknown
let status: number
let calls: InternalAxiosRequestConfig[]
const signal = new AbortController().signal

beforeEach(() => {
    calls = []
    status = 200
    api.defaults.adapter = async (config) => {
        calls.push(config)
        const response = { data: reply, status, statusText: "", headers: {}, config }
        if (status >= 400) throw new AxiosError("fail", "ERR_BAD_REQUEST", config, null, response)
        return response
    }
})

describe("listTeams", () => {
    it("traduz os filtros para a query da API", async () => {
        reply = { data: [team] }
        const result = await listTeams({ modalityId: "m1", seasonId: "s1", status: "APPROVED" }, signal)
        expect(calls[0].url).toBe("/api/team/")
        expect(calls[0].params).toEqual({ modality_id: "m1", season_id: "s1", status: "APPROVED" })
        expect(result[0].name).toBe("Info")
    })

    it("omite filtros ausentes", async () => {
        reply = { data: [] }
        await listTeams({ modalityId: "m1" }, signal)
        expect(calls[0].params).toEqual({ modality_id: "m1" })
        await listTeams({ mine: true }, signal)
        expect(calls[1].params).toEqual({ mine: "true" })
    })

    it("normaliza contagem ausente para zero e aceita data nulo", async () => {
        reply = { data: [{ ...team, members_count: null }] }
        expect((await listTeams({}, signal))[0].members_count).toBe(0)
        reply = { data: null }
        expect(await listTeams({}, signal)).toEqual([])
    })

    it("rejeita resposta fora do contrato", async () => {
        reply = { data: [{ name: "sem id" }] }
        await expect(listTeams({}, signal)).rejects.toThrow()
    })

    it("repassa erros de rede/HTTP", async () => {
        status = 403
        await expect(listTeams({}, signal)).rejects.toThrow()
    })
})


describe("createTeam", () => {
    const created = { team_id: "t1", name: "Falcões", modality_id: "m1", status: "DRAFT", invite_token: "abc", owner_id: "u1" }

    it("envia multipart com nome, modalidade e foto opcional", async () => {
        reply = { data: created }
        const photo = new File(["x"], "logo.png", { type: "image/png" })
        const result = await createTeam({ name: "Falcões", modalityId: "m1", photo })
        const body = calls[0].data as FormData
        expect(calls[0].method).toBe("post")
        expect(calls[0].url).toBe("/api/team/")
        expect(body.get("name")).toBe("Falcões")
        expect(body.get("modality_id")).toBe("m1")
        expect(body.get("photo")).toBeInstanceOf(File)
        expect(result.invite_token).toBe("abc")
    })

    it("omite a foto quando não informada", async () => {
        reply = { data: created }
        await createTeam({ name: "Falcões", modalityId: "m1" })
        expect((calls[0].data as FormData).has("photo")).toBe(false)
    })

    it("rejeita resposta fora do contrato", async () => {
        reply = { data: { name: "sem id" } }
        await expect(createTeam({ name: "Falcões", modalityId: "m1" })).rejects.toThrow()
    })
})

describe("convite", () => {
    const invite = { team_id: "t1", name: "Falcões", modality_name: "Futsal", members_count: 3, max_members: 10, owner_name: "Ana", captain_name: "Bia" }

    it("busca o convite pelo token, codificado", async () => {
        reply = { data: invite }
        const result = await getTeamInvite("a b", signal)
        expect(calls[0].method).toBe("get")
        expect(calls[0].url).toBe("/api/team/invite/a%20b")
        expect(result.name).toBe("Falcões")
        expect(result.captain_name).toBe("Bia")
    })

    it("normaliza contagem ausente para zero", async () => {
        reply = { data: { ...invite, members_count: null } }
        expect((await getTeamInvite("abc", signal)).members_count).toBe(0)
    })

    it("rejeita convite fora do contrato", async () => {
        reply = { data: { name: "sem id" } }
        await expect(getTeamInvite("abc", signal)).rejects.toThrow()
    })

    it("entra na equipe pelo token", async () => {
        reply = { data: { team_id: "t1" } }
        await joinTeam("abc")
        expect(calls[0].method).toBe("post")
        expect(calls[0].url).toBe("/api/team/invite/abc/join")
    })

    it("repassa o bloqueio do backend ao entrar", async () => {
        status = 409
        reply = { error: "Equipe cheia" }
        await expect(joinTeam("abc")).rejects.toThrow()
    })
})

describe("detalhe da equipe", () => {
    const detail = {
        team_id: "t1",
        name: "Falcões",
        status: "DRAFT",
        owner_id: "u1",
        captain_id: "u1",
        invite_token: "tok",
        submmited_at: "2026-11-02T10:00:00Z",
        next_match: { match_id: "m1", scheduled_date: "2026-12-12T15:30:00Z", team1: { team_id: "t1", name: "Falcões" }, team2: { team_id: "t2", name: "Tigres" } },
        members: [
            { user_id: "u1", name: "Ana", donation_status: "DONATION_CONFIRMED", gender: "F", joined_at: "2026-11-01T10:00:00Z" },
            { user_id: "u2", name: "Bia", donation_status: "DONATION_PENDING", gender: "M" },
            { user_id: "u3", name: "Caio" },
        ],
    }

    it("busca a equipe e valida membros, convite e próximo jogo", async () => {
        reply = { data: detail }
        const team = await getTeam("t1", signal)
        expect(calls[0].url).toBe("/api/team/t1")
        expect(team.invite_token).toBe("tok")
        expect(team.next_match?.opponent_name).toBe("Tigres")
        expect(team.members.map((member) => member.has_donated)).toEqual([true, false, false])
        expect(team.members.map((member) => member.gender)).toEqual(["FEMALE", "MALE", undefined])
        expect(team.submitted_at).toBe("2026-11-02T10:00:00Z")
    })

    it("deixa o adversário em aberto quando só a própria equipe está definida", async () => {
        reply = { data: { ...detail, next_match: { match_id: "m1", team1: null, team2: { team_id: "t1", name: "Falcões" } } } }
        const team = await getTeam("t1", signal)
        expect(team.next_match?.opponent_name).toBeUndefined()
    })

    it("aceita equipe sem membros, sem convite e sem próximo jogo", async () => {
        reply = { data: { team_id: "t1", name: "Falcões", status: "APPROVED", members: null } }
        const team = await getTeam("t1", signal)
        expect(team.members).toEqual([])
        expect(team.invite_token).toBeUndefined()
    })

    it("rejeita resposta fora do contrato", async () => {
        reply = { data: { ...detail, status: "OUTRO" } }
        await expect(getTeam("t1", signal)).rejects.toThrow()
    })

    it("propaga 403 para a tela tratar o sem acesso", async () => {
        status = 403
        reply = { error: "sem acesso" }
        await expect(getTeam("t1", signal)).rejects.toMatchObject({ response: { status: 403 } })
    })

    it("chama cada ação no endpoint certo", async () => {
        reply = { data: null }
        await setTeamCaptain("t1", "u 2")
        await removeTeamMember("t1", "u2")
        await leaveTeam("t1")
        await deleteTeam("t1")
        await regenerateTeamInvite("t1")
        expect(calls.map((call) => [call.method, call.url])).toEqual([
            ["patch", "/api/team/t1/members/u%202/captain"],
            ["delete", "/api/team/t1/members/u2"],
            ["delete", "/api/team/t1/leave"],
            ["delete", "/api/team/t1"],
            ["post", "/api/team/t1/invite/regenerate"],
        ])
    })

    it("aceita resposta vazia (204) nas ações", async () => {
        reply = ""
        await expect(deleteTeam("t1")).resolves.toBeUndefined()
    })
})

describe("ações do monitor", () => {
    it("confirma doação, aprova e rejeita pelos endpoints do backend", async () => {
        reply = { data: null }
        const { approveTeam, confirmMemberDonation, rejectTeam } = await import("./team-repository")
        await confirmMemberDonation("t1", "u1")
        await approveTeam("t1")
        await rejectTeam("t1", "Doação não entregue")
        expect(calls.map((call) => [call.method, call.url])).toEqual([
            ["patch", "/api/team/t1/members/u1/confirm-donation"],
            ["patch", "/api/team/t1/approve"],
            ["patch", "/api/team/t1/reject"],
        ])
        expect(JSON.parse(calls[2].data)).toEqual({ reason: "Doação não entregue" })
    })
})
