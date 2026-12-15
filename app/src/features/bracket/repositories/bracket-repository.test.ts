import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it } from "vitest"
import { api } from "@/lib/axios"
import { getBracket, listBracketMatches, listBrackets } from "./bracket-repository"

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
