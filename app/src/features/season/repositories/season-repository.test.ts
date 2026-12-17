import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it } from "vitest"
import { api } from "@/lib/axios"
import {
  closeSeasonRegistration,
  countPendingMatches,
  createSeason,
  editSeasonDates,
  finishSeason,
  getSeason,
  listSeasons,
  reopenSeasonRegistration,
} from "./season-repository"

const season = { season_id: "s1", name: "Intercurso 2026", year: 2026, status: "DRAFT", active: false }

const totals = { total_teams_created: 5, total_teams_submitted: 3, total_teams_approved: 2 }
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
    reply = { data: { ...season, ...totals, modality_ids: ["m1"], rules_document: "https://x/r.pdf", extra: 1 } }
    const result = await getSeason("s1", signal)
    expect(calls[0].url).toBe("/api/season/s1")
    expect(result.modality_ids).toEqual(["m1"])
    expect(result.rules_document).toBe("https://x/r.pdf")
    expect(result.total_teams_submitted).toBe(3)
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

describe("editSeasonDates", () => {
  const editedPayload = { ...withoutYear, status: "REGISTRATION_OPEN", registration_closed_at: null, message: "Datas da temporada atualizadas com sucesso!" }

  it("faz PATCH só com as datas informadas, em ISO, e o motivo aparado", async () => {
    reply = { data: editedPayload }
    const result = await editSeasonDates("s 1", { registration_end_date: "2026-03-25T23:59", reason: "  Feriado  " })
    expect(calls[0].method).toBe("patch")
    expect(calls[0].url).toBe("/api/season/s%201/dates")
    expect(JSON.parse(calls[0].data)).toEqual({ new_registration_end_date: new Date("2026-03-25T23:59").toISOString(), reason: "Feriado" })
    expect(result.status).toBe("REGISTRATION_OPEN")
  })

  it("envia a abertura e omite campos vazios e motivo em branco", async () => {
    reply = { data: editedPayload }
    await editSeasonDates("s1", { registration_start_date: "2026-03-02T08:00", registration_end_date: "", reason: "  " })
    expect(JSON.parse(calls[0].data)).toEqual({ new_registration_start_date: new Date("2026-03-02T08:00").toISOString() })
  })

  it("repassa o erro HTTP e rejeita resposta inválida", async () => {
    status = 400
    await expect(editSeasonDates("s1", { registration_end_date: "2026-03-25T23:59" })).rejects.toThrow()
    status = 200
    reply = { data: { ...editedPayload, status: "OUTRO" } }
    await expect(editSeasonDates("s1", { registration_end_date: "2026-03-25T23:59" })).rejects.toThrow()
  })
})

describe("closeSeasonRegistration", () => {
  it("faz POST sem corpo e devolve a temporada com inscrições encerradas", async () => {
    reply = { data: { ...withoutYear, status: "REGISTRATION_CLOSED", registration_closed_at: "2026-03-10T12:00:00", message: "ok" } }
    const result = await closeSeasonRegistration("s 1")
    expect(calls[0].method).toBe("post")
    expect(calls[0].url).toBe("/api/season/s%201/close-registration")
    expect(calls[0].data).toBeUndefined()
    expect(result.status).toBe("REGISTRATION_CLOSED")
  })

  it("repassa o erro HTTP", async () => {
    status = 400
    await expect(closeSeasonRegistration("s1")).rejects.toThrow()
  })
})

describe("reopenSeasonRegistration", () => {
  it("envia a nova data de encerramento em ISO e devolve a temporada reaberta", async () => {
    reply = { data: { ...withoutYear, status: "REGISTRATION_OPEN", registration_closed_at: null, message: "ok" } }
    const result = await reopenSeasonRegistration("s 1", "2026-04-01T23:59")
    expect(calls[0].method).toBe("post")
    expect(calls[0].url).toBe("/api/season/s%201/reopen-registration")
    expect(JSON.parse(calls[0].data)).toEqual({ new_registration_end_date: new Date("2026-04-01T23:59").toISOString() })
    expect(result.status).toBe("REGISTRATION_OPEN")
  })

  it("repassa o erro HTTP", async () => {
    status = 400
    await expect(reopenSeasonRegistration("s1", "2026-04-01T23:59")).rejects.toThrow()
  })
})
