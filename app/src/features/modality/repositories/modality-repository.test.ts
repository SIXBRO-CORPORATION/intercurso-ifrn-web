import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it } from "vitest"
import { api } from "@/lib/axios"
import { createModality, listAllModalities, listModalities, setModalityActive } from "./modality-repository"

const modality = {
  modality_id: "m1",
  name: "Futsal",
  min_members: 5,
  max_members: 10,
  gender_mode: "MIXED",
  min_male_members: 1,
  min_female_members: 1,
  active: true,
  photo: null,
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

describe("listModalities", () => {
  it("envia a temporada e devolve as modalidades como a API entrega", async () => {
    reply = { data: [modality, { ...modality, modality_id: "m2", name: "Vôlei" }] }
    const result = await listModalities("s1", signal)
    expect(calls[0].url).toBe("/api/modality/")
    expect(calls[0].params).toEqual({ season_id: "s1" })
    expect(result.map((item) => item.modality_id)).toEqual(["m1", "m2"])
  })

  it("não envia query sem temporada e aceita data nulo", async () => {
    reply = { data: null }
    expect(await listModalities(undefined, signal)).toEqual([])
    expect(calls[0].params).toBeUndefined()
  })

  it("rejeita resposta fora do contrato", async () => {
    reply = { data: [{ ...modality, gender_mode: "OUTRO" }] }
    await expect(listModalities(undefined, signal)).rejects.toThrow()
  })

  it("repassa erros de rede/HTTP", async () => {
    status = 500
    await expect(listModalities(undefined, signal)).rejects.toThrow()
  })
})

describe("createModality", () => {
  const input = { name: "Futsal", min_members: 5, max_members: 10, gender_mode: "MALE", num_periods: 2, period_durations_minutes: 20, score_type: "GOALS", tiebreak_mode: "PENALTIES" } as const
  const created = {
    modality_id: "m1",
    name: "Futsal",
    min_members: 5,
    max_members: 10,
    gender_mode: "MALE",
    min_male_members: null,
    min_female_members: null,
    active: true,
    configuration: { num_periods: 2, period_durations_minutes: 20, score_type: "GOALS", tiebreak_mode: "PENALTIES", metadata: null },
    message: "Modalidade cadastrada com sucesso!",
  }

  it("envia POST com o corpo e devolve a modalidade criada", async () => {
    reply = { data: created }
    const result = await createModality(input)
    expect(calls[0].method).toBe("post")
    expect(calls[0].url).toBe("/api/modality/")
    expect(JSON.parse(calls[0].data)).toEqual(input)
    expect(result.modality_id).toBe("m1")
  })

  it("rejeita resposta fora do contrato e repassa erros HTTP", async () => {
    reply = { data: { ...created, gender_mode: "OUTRO" } }
    await expect(createModality(input)).rejects.toThrow()
    status = 400
    await expect(createModality(input)).rejects.toThrow()
  })
})

describe("setModalityActive", () => {
  it("envia PATCH com active e devolve o estado novo", async () => {
    reply = { data: { modality_id: "m 1", name: "Futsal", active: false, message: "Modalidade desativada com sucesso!" } }
    const result = await setModalityActive("m 1", false)
    expect(calls[0].method).toBe("patch")
    expect(calls[0].url).toBe("/api/modality/m%201/")
    expect(JSON.parse(calls[0].data)).toEqual({ active: false })
    expect(result.active).toBe(false)
  })

  it("repassa 404", async () => {
    status = 404
    await expect(setModalityActive("x", true)).rejects.toThrow()
  })
})

describe("listAllModalities", () => {
  it("lê /admin e aceita data nulo", async () => {
    reply = { data: null }
    expect(await listAllModalities(signal)).toEqual([])
    expect(calls[0].url).toBe("/api/modality/admin")
  })
})
