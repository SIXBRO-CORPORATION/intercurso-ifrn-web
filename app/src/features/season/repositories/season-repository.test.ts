import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it } from "vitest"
import { api } from "@/lib/axios"
import { countPendingMatches, createSeason, finishSeason, getSeason, listSeasons } from "./season-repository"

const season = { season_id: "s1", name: "Intercurso 2026", year: 2026, status: "DRAFT", active: false }

const withoutYear = { season_id: "s1", name: "Intercurso 2026", status: "DRAFT", active: false }
const finishedPayload = { ...withoutYear, status: "FINISHED", active: false, finished_at: "2026-12-01T10:00:00", message: "ok" }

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

describe("listSeasons", () => {
  it("devolve as temporadas e trata data nulo como lista vazia", async () => {
    reply = { data: [season] }
    expect((await listSeasons(signal))[0].season_id).toBe("s1")
    expect(calls[0].url).toBe("/api/season/")
    reply = { data: null }
    expect(await listSeasons(signal)).toEqual([])
  })

  it("rejeita status desconhecido e repassa erro HTTP", async () => {
    reply = { data: [{ ...season, status: "OUTRO" }] }
    await expect(listSeasons(signal)).rejects.toThrow()
    status = 403
    await expect(listSeasons(signal)).rejects.toThrow()
  })
})

describe("getSeason", () => {
  it("busca pelo id e devolve modalidades e regulamento", async () => {
    reply = { data: { ...season, modality_ids: ["m1"], rules_document: "https://x/r.pdf", extra: 1 } }
    const result = await getSeason("s1", signal)
    expect(calls[0].url).toBe("/api/season/s1")
    expect(result.modality_ids).toEqual(["m1"])
    expect(result.rules_document).toBe("https://x/r.pdf")
  })

  it("rejeita detalhe sem modality_ids", async () => {
    reply = { data: season }
    await expect(getSeason("s1", signal)).rejects.toThrow()
  })
})

describe("createSeason", () => {
  const form = {
    name: "Intercurso 2027",
    year: 2027,
    modality_ids: ["m1", "m2"],
    open_immediately: false,
    registration_start_date: "2027-03-01T08:00",
    registration_end_date: "2027-03-20T23:59",
  }

  it("envia multipart com datas em ISO, todas as modalidades e o regulamento", async () => {
    reply = { data: { ...season, season_id: "s9" } }
    const file = new File(["%PDF"], "r.pdf", { type: "application/pdf" })
    const result = await createSeason({ ...form, rules_document: file })
    const body = calls[0].data as FormData
    expect(calls[0].method).toBe("post")
    expect(calls[0].url).toBe("/api/season/")
    expect(body.getAll("modality_ids")).toEqual(["m1", "m2"])
    expect(body.get("registration_start_date")).toBe(new Date(form.registration_start_date).toISOString())
    expect(body.get("open_immediately")).toBe("false")
    expect(body.get("rules_document")).toBeInstanceOf(File)
    expect(result.season_id).toBe("s9")
  })

  it("omite a data de abertura e o arquivo ao abrir imediatamente", async () => {
    reply = { data: season }
    await createSeason({ ...form, open_immediately: true })
    const body = calls[0].data as FormData
    expect(body.has("registration_start_date")).toBe(false)
    expect(body.has("rules_document")).toBe(false)
  })
})

describe("finishSeason", () => {
  it("envia o nome de confirmação e devolve a temporada finalizada", async () => {
    reply = { data: finishedPayload }
    const result = await finishSeason("s 1", "Intercurso 2026")
    expect(calls[0].method).toBe("post")
    expect(calls[0].url).toBe("/api/season/s%201/finish")
    expect(JSON.parse(calls[0].data)).toEqual({ confirmation_name: "Intercurso 2026" })
    expect(result.status).toBe("FINISHED")
  })

  it("repassa o erro HTTP e rejeita resposta inválida", async () => {
    status = 400
    await expect(finishSeason("s1", "x")).rejects.toThrow()
    status = 200
    reply = { data: { ...finishedPayload, status: "OUTRO" } }
    await expect(finishSeason("s1", "x")).rejects.toThrow()
  })
})

describe("countPendingMatches", () => {
  it("soma agendadas e em andamento da temporada, uma consulta por status", async () => {
    reply = { data: { items: [], total: 2, page: 1, size: 1 } }
    expect(await countPendingMatches("s1", signal)).toBe(4)
    expect(calls).toHaveLength(2)
    expect(calls.map((c) => c.params.get("status")).sort()).toEqual(["IN_PROGRESS", "SCHEDULED"])
    expect(calls.every((c) => c.url === "/api/match/" && c.params.get("season_id") === "s1" && c.params.get("size") === "1")).toBe(true)
  })

  it("repassa o erro HTTP", async () => {
    status = 500
    await expect(countPendingMatches("s1", signal)).rejects.toThrow()
  })
})
