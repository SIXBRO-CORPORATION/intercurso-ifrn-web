import { describe, expect, it } from "vitest"
import {
  activeSeasonSchema,
  finishedSeasonResponseSchema,
  matchTotalResponseSchema,
  seasonDetailResponseSchema,
  seasonStatusResponseSchema,
} from "./season-schema"

const season = { season_id: "s1", name: "Intercurso 2026", year: 2026, status: "IN_PROGRESS", active: true }

describe("activeSeasonSchema", () => {
  it("aceita a temporada e ignora campos extras", () => {
    expect(activeSeasonSchema.parse({ success_bool: true, data: { ...season, extra: "x" } }).data).toEqual(season)
  })

  it("aceita a temporada de fallback, que não está mais ativa", () => {
    expect(activeSeasonSchema.parse({ data: { ...season, status: "FINISHED", active: false } }).data?.season_id).toBe("s1")
  })

  it("trata data nulo como nenhuma temporada", () => {
    expect(activeSeasonSchema.parse({ data: null }).data).toBeNull()
  })

  it("rejeita status desconhecido e campo obrigatório ausente", () => {
    expect(() => activeSeasonSchema.parse({ data: { ...season, status: "OUTRO" } })).toThrow()
    expect(() => activeSeasonSchema.parse({ data: { ...season, year: undefined } })).toThrow()
  })
})

describe("finishedSeasonResponseSchema", () => {
  it("aceita a temporada finalizada e ignora campos extras", () => {
    const withoutYear = { season_id: "s1", name: "Intercurso 2026", status: "IN_PROGRESS", active: true }
    const data = { ...withoutYear, status: "FINISHED", active: false, finished_at: "2026-12-01T10:00:00", message: "ok" }
    expect(finishedSeasonResponseSchema.parse({ data }).data).toEqual({ ...withoutYear, status: "FINISHED", active: false, finished_at: "2026-12-01T10:00:00" })
  })

  it("rejeita status desconhecido", () => {
    expect(() => finishedSeasonResponseSchema.parse({ data: { ...season, status: "OUTRO" } })).toThrow()
  })
})

describe("matchTotalResponseSchema", () => {
  it("lê apenas o total da página de partidas", () => {
    expect(matchTotalResponseSchema.parse({ data: { items: [], total: 4, page: 1, size: 1 } }).data.total).toBe(4)
  })

  it("rejeita total ausente", () => {
    expect(() => matchTotalResponseSchema.parse({ data: { items: [] } })).toThrow()
  })
})

describe("seasonDetailResponseSchema", () => {
  // Payload real de GET /api/season/{id}: traz também campos que o front não usa.
  const detail = {
    ...season,
    modality_ids: ["m1"],
    registration_start_date: "2026-03-01T08:00:00Z",
    registration_end_date: "2026-03-20T23:59:00Z",
    registration_opened_at: null,
    registration_closed_at: null,
    rules_document: null,
    total_teams_created: 5,
    total_teams_submitted: 3,
    total_teams_approved: 2,
    available_actions: ["edit_registration_end_date", "close_registration_early"],
  }

  it("lê as estatísticas de equipes e ignora os demais campos extras", () => {
    const parsed = seasonDetailResponseSchema.parse({ data: detail }).data
    expect([parsed.total_teams_created, parsed.total_teams_submitted, parsed.total_teams_approved]).toEqual([5, 3, 2])
    expect(parsed).not.toHaveProperty("available_actions")
  })

  it("rejeita detalhe sem estatística ou com valor não inteiro", () => {
    expect(() => seasonDetailResponseSchema.parse({ data: { ...detail, total_teams_approved: undefined } })).toThrow()
    expect(() => seasonDetailResponseSchema.parse({ data: { ...detail, total_teams_created: 1.5 } })).toThrow()
  })
})

describe("seasonStatusResponseSchema", () => {
  // Payload real de PATCH /dates, /close-registration e /reopen-registration (SeasonStatusResponse, sem `year`).
  const status = {
    season_id: "s1",
    name: "Intercurso 2026",
    status: "REGISTRATION_CLOSED",
    active: true,
    registration_start_date: "2026-03-01T08:00:00Z",
    registration_end_date: "2026-03-20T23:59:00Z",
    registration_closed_at: "2026-03-10T12:00:00",
    finished_at: null,
    message: "Inscrições encerradas antecipadamente com sucesso!",
  }

  it("lê a temporada com o horário de encerramento das inscrições", () => {
    const parsed = seasonStatusResponseSchema.parse({ data: status }).data
    expect(parsed.status).toBe("REGISTRATION_CLOSED")
    expect(parsed.registration_closed_at).toBe("2026-03-10T12:00:00")
  })

  it("rejeita status desconhecido", () => {
    expect(() => seasonStatusResponseSchema.parse({ data: { ...status, status: "OUTRO" } })).toThrow()
  })
})
