import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it } from "vitest"
import { api } from "@/lib/axios"
import { createBracket, deleteBracketMatch, drawKnockoutStage, getBracket, listBracketMatches, listBrackets, previewBracket, resortBracket, updateBracketMatch } from "./bracket-repository"

const summary = {
  bracket_id: "b1",
  season_id: "s1",
  modality_id: "m1",
  modality_name: "Futsal",
  format: "KNOCKOUT",
  status: "ACTIVE",
  total_matches: 3,
  started_matches: 0,
  finished_matches: 0,
  available_actions: [],
}
const match = {
  match_id: "x1",
  bracket_id: "b1",
  group_name: null,
  team1_id: null,
  team1_name: null,
  team2_id: null,
  team2_name: null,
  scheduled_date: null,
  match_type: "FINAL",
  match_category: "KNOCKOUT",
  status: "SCHEDULED",
  round_name: "Final",
  round_order: 2,
}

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

describe("listBrackets", () => {
  it("busca pela temporada e trata data nulo como lista vazia", async () => {
    reply = { data: [summary] }
    expect((await listBrackets("s 1", signal))[0].bracket_id).toBe("b1")
    expect(calls[0].url).toBe("/api/bracket/season/s%201")
    reply = { data: null }
    expect(await listBrackets("s1", signal)).toEqual([])
  })

  it("repassa erro HTTP", async () => {
    reply = { detail: "x" }
    status = 500
    await expect(listBrackets("s1", signal)).rejects.toThrow()
  })
})

describe("getBracket", () => {
  it("busca o detalhe pelo id", async () => {
    reply = { data: { ...summary, configuration: {}, classified_per_group: null, groups: [], matches: [match] } }
    const result = await getBracket("b1", signal)
    expect(calls[0].url).toBe("/api/bracket/b1")
    expect(result.matches[0].round_name).toBe("Final")
  })

  it("rejeita resposta sem grupos", async () => {
    reply = { data: summary }
    await expect(getBracket("b1", signal)).rejects.toThrow()
  })
})

describe("listBracketMatches", () => {
  it("busca as partidas do chaveamento", async () => {
    reply = { data: [match] }
    const result = await listBracketMatches("b1", signal)
    expect(calls[0].url).toBe("/api/bracket/b1/matches")
    expect(result[0].match_id).toBe("x1")
  })
})

describe("previewBracket", () => {
  it("envia modalidade e formato na query e valida a sugestão", async () => {
    reply = {
      data: { modality_id: "m1", format: "KNOCKOUT", team_count: 5, byes_estimated: 3, suggested_configuration: { has_third_place: true }, total_matches_estimated: 7, matches_by_round: [4, 2, 1] },
    }
    const result = await previewBracket({ modalityId: "m1", format: "KNOCKOUT" }, signal)
    expect(calls[0].url).toBe("/api/bracket/preview")
    expect(calls[0].params).toEqual({ modality_id: "m1", format: "KNOCKOUT" })
    expect(result.byes_estimated).toBe(3)
  })

  it("repassa erro HTTP do backend", async () => {
    status = 400
    reply = { error: "x", code: "BUSINESS_ERROR" }
    await expect(previewBracket({ modalityId: "m1", format: "KNOCKOUT" }, signal)).rejects.toMatchObject({ response: { status: 400 } })
  })
})

describe("createBracket", () => {
  const body = {
    bracket_id: "b1",
    season_id: "s1",
    modality_id: "m1",
    format: "KNOCKOUT",
    configuration: {},
    status: "ACTIVE",
    teams_count: 5,
    groups_created: 0,
    matches_created: 7,
    byes_created: 3,
    season_transitioned_to_in_progress: false,
  }

  it("posta o corpo do backend e devolve o bracket criado", async () => {
    reply = { data: body, message: "Chaveamento criado com sucesso!" }
    const result = await createBracket({ modalityId: "m1", format: "KNOCKOUT", configuration: { rounds: 2 } })
    expect(calls[0].method).toBe("post")
    expect(calls[0].url).toBe("/api/bracket/")
    expect(JSON.parse(calls[0].data)).toEqual({ modality_id: "m1", format: "KNOCKOUT", configuration: { rounds: 2 } })
    expect(result.bracket_id).toBe("b1")
  })

  it("omite a configuração quando não informada", async () => {
    reply = { data: body }
    await createBracket({ modalityId: "m1", format: "KNOCKOUT" })
    expect(JSON.parse(calls[0].data)).toEqual({ modality_id: "m1", format: "KNOCKOUT" })
  })
})

const drawn = {
  bracket_id: "b1",
  season_id: "s1",
  modality_id: "m1",
  format: "GROUP_STAGE_KNOCKOUT",
  configuration: { classified_per_group: 2 },
  status: "ACTIVE",
  teams_count: 4,
  groups_created: 0,
  matches_created: 2,
  byes_created: 0,
  season_transitioned_to_in_progress: false,
}

describe("resortBracket e drawKnockoutStage", () => {
  it.each([
    ["resort", resortBracket],
    ["knockout-draw", drawKnockoutStage],
  ])("posta em %s e valida o resultado", async (path, call) => {
    reply = { data: drawn }
    expect((await call("b 1")).matches_created).toBe(2)
    expect(calls[0].method).toBe("post")
    expect(calls[0].url).toBe(`/api/bracket/b%201/${path}`)
  })
})

// MatchResponse do backend: sem nomes das equipes e sem local.
const updated = {
  match_id: "x1",
  bracket_id: "b1",
  team1_id: "t1",
  team2_id: null,
  scheduled_date: "2026-12-20T14:00:00",
  status: "SCHEDULED",
  match_type: "FINAL",
  match_category: "KNOCKOUT",
}

describe("updateBracketMatch", () => {
  it("envia só os campos informados, com local vazio para apagar", async () => {
    reply = { data: updated, message: "Partida atualizada com sucesso!" }
    const result = await updateBracketMatch({ matchId: "x 1", team1Id: "t1", location: "" })
    expect(calls[0].method).toBe("patch")
    expect(calls[0].url).toBe("/api/bracket/match/x%201")
    expect(JSON.parse(calls[0].data)).toEqual({ team1_id: "t1", location: "" })
    expect(result.team1_id).toBe("t1")
  })

  it("mapeia data e segunda equipe para o corpo do backend", async () => {
    reply = { data: updated }
    await updateBracketMatch({ matchId: "x1", scheduledDate: "2026-12-20T14:00:00", team2Id: "t2" })
    expect(JSON.parse(calls[0].data)).toEqual({ scheduled_date: "2026-12-20T14:00:00", team2_id: "t2" })
  })
})

describe("deleteBracketMatch", () => {
  it("apaga a partida pelo id", async () => {
    reply = { success: true, data: { match_id: "x1" }, message: "Partida deletada com sucesso!" }
    expect((await deleteBracketMatch("x1")).match_id).toBe("x1")
    expect(calls[0].method).toBe("delete")
    expect(calls[0].url).toBe("/api/bracket/match/x1")
  })
})
