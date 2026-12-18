import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it } from "vitest"
import { api } from "@/lib/axios"
import { createTeam, getTeamInvite, joinTeam, listTeams } from "./team-repository"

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
