import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError } from "axios"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { makeMatch } from "@/tests/match-fixtures"
import type { MatchDetail } from "../types/match"
import { MatchConsoleView } from "./match-console-view"

const repository = vi.hoisted(() => ({
  getMatch: vi.fn(),
  startMatch: vi.fn(),
  registerEvent: vi.fn(),
  registerPenaltyKick: vi.fn(),
  undoLastEvent: vi.fn(),
  deleteEvent: vi.fn(),
  runMatchAction: vi.fn(),
}))
vi.mock("../repositories/match-repository", () => repository)
vi.mock("../hooks/use-match-live", () => ({ useMatchLive: () => "open" }))

const players1 = [{ user_id: "p1", name: "Larissa Medeiros" }, { user_id: "p2", name: "Ana Beatriz Souza" }]
const players2 = [{ user_id: "p3", name: "Renata Alves" }, { user_id: "p4", name: "Tainá Freitas" }]

function football(overrides: Partial<MatchDetail> = {}): MatchDetail {
  return {
    ...makeMatch({ setsWon: null, score: [15, 13], category: "KNOCKOUT" }),
    modality_name: "Handebol feminino",
    modality_configuration: { num_periods: 2, period_duration_minutes: 20, score_type: "GOALS" },
    current_period: 2,
    clock_seconds: 755,
    clock_running: true,
    team1_players: players1,
    team2_players: players2,
    ...overrides,
  }
}

const axiosError = (status: number, error: string) => Object.assign(new AxiosError("fail"), { response: { status, data: { error } } })

function setup(match: MatchDetail | null) {
  repository.getMatch.mockResolvedValue(match)
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MatchConsoleView id="m1" />
    </QueryClientProvider>,
  )
}

beforeEach(() => Object.values(repository).forEach((fn) => fn.mockReset()))
afterEach(() => vi.useRealTimers())

describe("MatchConsoleView", () => {
  it("antes do apito mostra os elencos e só começa segurando o botão", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    repository.startMatch.mockResolvedValue(football())
    setup(football({ status: "SCHEDULED", clock_running: false, clock_seconds: null, current_period: null, timeline: [] }))

    expect(await screen.findByText("Larissa Medeiros")).toBeTruthy()
    expect(screen.getByText("Renata Alves")).toBeTruthy()
    const hold = screen.getByRole("button", { name: /Segure para começar/ })

    fireEvent.pointerDown(hold)
    act(() => void vi.advanceTimersByTime(600))
    fireEvent.pointerUp(hold)
    act(() => void vi.advanceTimersByTime(1200))
    expect(repository.startMatch).not.toHaveBeenCalled()

    fireEvent.pointerDown(hold)
    await act(async () => void vi.advanceTimersByTime(1250))
    await vi.waitFor(() => expect(repository.startMatch).toHaveBeenCalled())
    expect(repository.startMatch.mock.calls[0][0]).toBe("m1")
  })

  it("lança um gol em dois passos e deixa desfazer", async () => {
    const user = userEvent.setup()
    const after = football({ team1: { ...football().team1!, score: 16 } })
    repository.registerEvent.mockResolvedValue(after)
    repository.undoLastEvent.mockResolvedValue(football())
    setup(football())

    await user.click(await screen.findByRole("button", { name: /Gol da Falcões/ }))
    const dialog = within(await screen.findByRole("dialog"))
    expect(dialog.getByRole("heading", { name: "Gol da Falcões. Quem marcou?" })).toBeTruthy()
    await user.click(dialog.getByRole("button", { name: /Larissa Medeiros/ }))

    expect(repository.registerEvent).toHaveBeenCalledWith("m1", { kind: "GOAL", team_id: "t1", player_id: "p1" })
    const toast = await screen.findByRole("status")
    expect(toast.textContent).toContain("Gol de Larissa Medeiros, 16 x 13")

    await user.click(within(toast).getByRole("button", { name: /Desfazer/ }))
    expect(repository.undoLastEvent).toHaveBeenCalledWith("m1")
  })

  it("aceita o número da atleta no teclado e não deixa escolher quem foi expulsa", async () => {
    const user = userEvent.setup()
    repository.registerEvent.mockResolvedValue(football())
    setup(football({ timeline: [{ event_id: "x", event_type: "EXPULSION", clock_seconds: 100, team_id: "t2", player_id: "p4" }] }))

    await user.click(await screen.findByRole("button", { name: /Gol da Tigres/ }))
    const dialog = within(await screen.findByRole("dialog"))
    expect((dialog.getByRole("button", { name: /Tainá Freitas/ }) as HTMLButtonElement).disabled).toBe(true)
    await user.keyboard("1")
    expect(repository.registerEvent).toHaveBeenCalledWith("m1", { kind: "GOAL", team_id: "t2", player_id: "p3" })
  })

  it("registra cartão pedindo time, atleta e tipo", async () => {
    const user = userEvent.setup()
    repository.registerEvent.mockResolvedValue(football())
    setup(football())

    await user.click(await screen.findByRole("button", { name: /Cartão/ }))
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /Tigres/ }))
    await user.click(screen.getByRole("button", { name: /Tainá Freitas/ }))
    await user.click(screen.getByRole("button", { name: "Vermelho" }))
    expect(repository.registerEvent).toHaveBeenCalledWith("m1", { kind: "RED", team_id: "t2", player_id: "p4" })
  })

  it("mostra a recusa do backend em português", async () => {
    const user = userEvent.setup()
    repository.registerEvent.mockRejectedValue(axiosError(400, "Jogador expulso não pode marcar pontos"))
    setup(football())

    await user.click(await screen.findByRole("button", { name: /Gol da Falcões/ }))
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /Ana Beatriz/ }))
    expect((await screen.findByRole("alert")).textContent).toBe("Jogador expulso não pode marcar pontos")
  })

  it("no mata-mata empatado, fim do tempo oferece os pênaltis", async () => {
    const user = userEvent.setup()
    repository.runMatchAction.mockResolvedValue(football())
    setup(football({ team1: { ...football().team1!, score: 20 }, team2: { ...football().team2!, score: 20 } }))

    await user.click(await screen.findByRole("button", { name: /Fim do tempo|Encerrar partida/ }))
    expect(await screen.findByRole("heading", { name: "Empate em 20 x 20" })).toBeTruthy()
    await user.click(screen.getByRole("button", { name: "Disputa de pênaltis" }))
    expect(repository.runMatchAction).toHaveBeenNthCalledWith(1, "m1", "period/end")
    expect(repository.runMatchAction).toHaveBeenNthCalledWith(2, "m1", "penalty-shootout/start")
  })

  it("intervalo oferece começar o próximo tempo", async () => {
    const user = userEvent.setup()
    repository.runMatchAction.mockResolvedValue(football())
    setup(football({ current_period: 1, clock_running: false, timeline: [{ event_id: "e", event_type: "PERIOD_END", clock_seconds: 1200 }] }))

    await user.click(await screen.findByRole("button", { name: /Começar 2º tempo/ }))
    expect(repository.runMatchAction).toHaveBeenCalledWith("m1", "period/start")
  })

  it("trata partida inexistente e erro de carregamento", async () => {
    setup(null)
    expect(await screen.findByText("Partida não encontrada")).toBeTruthy()
  })

  it("partida encerrada só leva à correção de lances", async () => {
    setup(football({ status: "FINISHED" }))
    expect((await screen.findByRole("link", { name: "Corrigir lances" })).getAttribute("href")).toBe("/partidas/m1/corrigir")
  })
})
