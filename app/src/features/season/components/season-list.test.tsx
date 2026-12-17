import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { SeasonList } from "./season-list"

const state = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))
vi.mock("../hooks/use-seasons", () => ({ useSeasons: () => state.value }))

const season = {
  season_id: "s1",
  name: "Intercurso 2026",
  year: 2026,
  status: "REGISTRATION_OPEN",
  active: true,
  registration_start_date: "2026-03-01T08:00:00",
  registration_end_date: "2026-03-20T23:59:00",
}

describe("SeasonList", () => {
  beforeEach(() => {
    state.value = { isPending: false, isError: false, data: [] }
  })

  it("mostra carregamento e erro", () => {
    state.value = { isPending: true }
    const { rerender } = render(<SeasonList />)
    expect(screen.getByRole("status").textContent).toContain("Carregando temporadas")

    state.value = { isPending: false, isError: true, refetch: vi.fn() }
    rerender(<SeasonList />)
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeTruthy()
  })

  it("sem temporada em curso, convida a começar a próxima", () => {
    state.value = { isPending: false, isError: false, data: [{ ...season, status: "FINISHED" }] }
    render(<SeasonList />)
    expect(screen.getByText("Nenhum Intercurso rolando agora.")).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Comece o Intercurso 2027" })).toBeTruthy()
    expect(screen.getByRole("link", { name: /Nova temporada/ }).getAttribute("href")).toBe("/temporadas/nova")
    expect(screen.getByText("Temporadas anteriores")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Ver Intercurso 2026" }).getAttribute("href")).toBe("/temporadas/s1")
    expect(screen.getByText("Encerrada")).toBeTruthy()
  })

  it("destaca a temporada em curso com link para o detalhe", () => {
    state.value = { isPending: false, isError: false, data: [season] }
    render(<SeasonList />)
    expect(screen.getByRole("heading", { level: 2, name: "Intercurso 2026" })).toBeTruthy()
    expect(screen.getByText("Inscrições abertas")).toBeTruthy()
    expect(screen.getByText("Inscrições: 01/03/2026 a 20/03/2026")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Abrir temporada/ }).getAttribute("href")).toBe("/temporadas/s1")
    expect(screen.getByText("Nenhuma temporada anterior.")).toBeTruthy()
  })
})
