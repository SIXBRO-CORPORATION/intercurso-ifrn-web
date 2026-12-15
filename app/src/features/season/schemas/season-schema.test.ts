import { describe, expect, it } from "vitest"
import { activeSeasonSchema, finishedSeasonResponseSchema, matchTotalResponseSchema } from "./season-schema"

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
