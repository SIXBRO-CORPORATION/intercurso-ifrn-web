import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { makeMatch } from "@/tests/match-fixtures"
import type { MatchDetail } from "../types/match"
import { MatchCorrectionsView } from "./match-corrections-view"

const repository = vi.hoisted(() => ({ getMatch: vi.fn(), deleteEvent: vi.fn() }))
vi.mock("../repositories/match-repository", () => repository)

const ev = (event_id: string, event_type: string, clock_seconds: number, extra: object = {}) => ({ event_id, event_type, clock_seconds, ...extra })

function finished(): MatchDetail {
  return {
    ...makeMatch({ setsWon: null, status: "FINISHED", score: [21, 20], winnerId: "t1", category: "KNOCKOUT" }),
    modality_name: "Handebol feminino",
    modality_configuration: { num_periods: 2, period_duration_minutes: 20, score_type: "GOALS" },
    team1_players: [{ user_id: "p1", name: "Larissa Medeiros" }],
    team2_players: [{ user_id: "p2", name: "Renata Alves" }, { user_id: "p3", name: "Tainá Freitas" }],
    timeline: [
      ev("s", "MATCH_STARTED", 0),
      ev("e1", "PERIOD_END", 1200),
      ev("s2", "PERIOD_START", 1200),
      ev("y1", "CARD_YELLOW", 1300, { team_id: "t2", player_id: "p3" }),
      ev("y2", "CARD_YELLOW", 1500, { team_id: "t2", player_id: "p3" }),
      ev("x", "EXPULSION", 1500, { team_id: "t2", player_id: "p3" }),
      ev("g2", "GOAL", 1600, { team_id: "t2", player_id: "p2" }),
      ev("g1", "GOAL", 1700, { team_id: "t1", player_id: "p1" }),
    ],
  }
}

const axiosError = (error: string) => Object.assign(new AxiosError("fail"), { response: { status: 400, data: { error } } })

function setup(match: MatchDetail | null = finished()) {
  repository.getMatch.mockResolvedValue(match)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MatchCorrectionsView id="m1" />
    </QueryClientProvider>,
  )
  return client
}

beforeEach(() => Object.values(repository).forEach((fn) => fn.mockReset()))

describe("MatchCorrectionsView", () => {
  it("lista os lances por tempo, com o mais novo primeiro", async () => {
    setup()
    expect(await screen.findByRole("heading", { level: 1, name: "Corrigir lances" })).toBeTruthy()
    expect(await screen.findByRole("tab", { name: "2º tempo", selected: true })).toBeTruthy()
    const list = await screen.findAllByRole("button", { pressed: false })
    expect(list[0].textContent).toContain("Gol de Larissa")
    expect(screen.getByText("Vencedora: Falcões")).toBeTruthy()
  })

  it("mostra o impacto no placar e na vencedora antes de apagar", async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole("button", { name: /Gol de Larissa/ }))
    const panel = within(screen.getByRole("complementary", { name: "Lance selecionado" }))
    expect(panel.getByText("MUDA O VENCEDOR")).toBeTruthy()
    expect(panel.getByRole("heading", { name: "Apagar gol de Larissa (28')?" })).toBeTruthy()
    expect(panel.getByText(/21 x 20/).textContent).toContain("20 x 20")
  })

  it("não oferece apagar início e fim de tempo", async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole("button", { name: /Início do período/ }))
    const panel = within(screen.getByRole("complementary", { name: "Lance selecionado" }))
    expect(panel.getByText(/não podem ser apagados/)).toBeTruthy()
    expect(panel.queryByRole("button")).toBeNull()
  })

  it("segundo amarelo avisa que a expulsão sai junto", async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByRole("heading", { level: 1, name: "Corrigir lances" })
    await user.click((await screen.findAllByRole("button", { name: /Amarelo para Tainá/ }))[0])
    const panel = within(screen.getByRole("complementary", { name: "Lance selecionado" }))
    expect(panel.getByText("CARTÕES LIGADOS")).toBeTruthy()
    expect(panel.getByText("apaga junto")).toBeTruthy()
  })

  it("apaga o lance e mostra o alerta de correção do backend", async () => {
    const user = userEvent.setup()
    const updated = { ...finished(), team1: { ...finished().team1!, score: 20 }, correction_alert: { previous_score: "21x20", corrected_score: "20x20", current_status: "EMPATE", required_actions: ["Corrigir manualmente a próxima fase se necessário"], note: "O vencedor da partida NÃO foi alterado automaticamente." } }
    repository.deleteEvent.mockResolvedValue(updated)
    setup()

    await user.click(await screen.findByRole("button", { name: /Gol de Larissa/ }))
    await user.click(screen.getByRole("button", { name: "Apagar gol" }))

    expect(repository.deleteEvent).toHaveBeenCalledWith("m1", "g1")
    expect(await screen.findByText("Gol apagado. Placar agora 20 x 20.")).toBeTruthy()
    expect(screen.getByText(/Resultado corrigido: 21x20 → 20x20/)).toBeTruthy()
    expect(screen.getByText("Corrigir manualmente a próxima fase se necessário")).toBeTruthy()
  })

  it("mostra a recusa do backend", async () => {
    const user = userEvent.setup()
    repository.deleteEvent.mockRejectedValue(axiosError("Evento não encontrado ou já havia sido corrigido anteriormente"))
    setup()
    await user.click(await screen.findByRole("button", { name: /Gol de Larissa/ }))
    await user.click(screen.getByRole("button", { name: "Apagar gol" }))
    expect((await screen.findByRole("alert")).textContent).toContain("já havia sido corrigido")
  })

  it("mantém os lances quando a atualização em segundo plano falha", async () => {
    const client = setup()
    await screen.findByRole("button", { name: /Gol de Larissa/ })
    repository.getMatch.mockRejectedValue(axiosError("x"))
    await act(() => client.refetchQueries())
    // o TanStack Query avisa os observadores no próximo tick
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(client.getQueryState(["match", "m1"])?.status).toBe("error")
    expect(screen.getByRole("button", { name: /Gol de Larissa/ })).toBeTruthy()
  })

  it("partida agendada não tem o que corrigir", async () => {
    setup({ ...finished(), status: "SCHEDULED" })
    expect(await screen.findByText("Esta partida ainda não começou")).toBeTruthy()
  })
})
