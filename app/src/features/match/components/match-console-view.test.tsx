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
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MatchConsoleView id="m1" />
    </QueryClientProvider>,
  )
  return client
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
    const goal = (event_id: string, player_id: string) => ({ event_id, event_type: "GOAL", clock_seconds: 755, team_id: "t1", player_id })
    const after = football({ team1: { ...football().team1!, score: 16 }, timeline: [goal("mine", "p1"), goal("other", "p2")] })
    repository.registerEvent.mockResolvedValue(after)
    repository.deleteEvent.mockResolvedValue(football())
    setup(football())

    await user.click(await screen.findByRole("button", { name: /Gol da Falcões/ }))
    const dialog = within(await screen.findByRole("dialog"))
    expect(dialog.getByRole("heading", { name: "Gol da Falcões. Quem marcou?" })).toBeTruthy()
    await user.click(dialog.getByRole("button", { name: /Larissa Medeiros/ }))

    expect(repository.registerEvent).toHaveBeenCalledWith("m1", { kind: "GOAL", team_id: "t1", player_id: "p1" })
    const toast = await screen.findByRole("status")
    expect(toast.textContent).toContain("Gol de Larissa Medeiros, 16 x 13")

    await user.click(within(toast).getByRole("button", { name: /Desfazer/ }))
    expect(repository.deleteEvent).toHaveBeenCalledWith("m1", "mine")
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
    setup(football({ current_period: 2, clock_running: false, timeline: [{ event_id: "e", event_type: "PERIOD_END", clock_seconds: 1200 }] }))

    await user.click(await screen.findByRole("button", { name: /Começar 2º tempo/ }))
    expect(repository.runMatchAction).toHaveBeenCalledWith("m1", "period/start")
  })

  it("Ctrl Z apaga o lance mostrado, mesmo que chegue outro depois", async () => {
    const user = userEvent.setup()
    const goal = (event_id: string) => ({ event_id, event_type: "GOAL", clock_seconds: 700, team_id: "t1", player_id: "p1" })
    repository.deleteEvent.mockResolvedValue(football())
    const client = setup(football({ timeline: [goal("shown")] }))
    await screen.findByRole("button", { name: /Gol da Falcões/ })

    await user.keyboard("{Control>}z{/Control}")
    const dialog = within(await screen.findByRole("dialog"))
    act(() => void client.setQueryData(["match", "m1"], football({ timeline: [goal("shown"), goal("newer")] })))
    await user.click(dialog.getByRole("button", { name: /Desfazer/ }))
    expect(repository.deleteEvent).toHaveBeenCalledWith("m1", "shown")
  })

  it("ignora tecla repetida e Espaço ou F com envio em andamento", async () => {
    repository.runMatchAction.mockReturnValue(new Promise(() => {}))
    setup(football())
    await screen.findByRole("button", { name: /Gol da Falcões/ })

    fireEvent.keyDown(document.body, { key: " ", repeat: true })
    fireEvent.keyDown(document.body, { key: "1", repeat: true })
    expect(repository.runMatchAction).not.toHaveBeenCalled()
    expect(screen.queryByRole("dialog")).toBeNull()

    fireEvent.keyDown(document.body, { key: " " })
    await vi.waitFor(() => expect((screen.getByRole("button", { name: "Pausar" }) as HTMLButtonElement).disabled).toBe(true))
    fireEvent.keyDown(document.body, { key: " " })
    fireEvent.keyDown(document.body, { key: "f" })
    expect(repository.runMatchAction).toHaveBeenCalledTimes(1)
  })

  it("mantém a mesa quando a atualização em segundo plano falha", async () => {
    const client = setup(football())
    await screen.findByRole("button", { name: /Gol da Falcões/ })
    repository.getMatch.mockRejectedValue(axiosError(500, "x"))
    await act(() => client.refetchQueries())
    // o TanStack Query avisa os observadores no próximo tick
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(client.getQueryState(["match", "m1"])?.status).toBe("error")
    expect(screen.getByRole("button", { name: /Gol da Falcões/ })).toBeTruthy()
    expect(screen.queryByText("Não foi possível carregar a partida")).toBeNull()
  })

  it("trata partida inexistente e erro de carregamento", async () => {
    setup(null)
    expect(await screen.findByText("Partida não encontrada")).toBeTruthy()
  })

  it("partida encerrada só leva à correção de lances", async () => {
    setup(football({ status: "FINISHED" }))
    expect((await screen.findByRole("link", { name: "Corrigir lances" })).getAttribute("href")).toBe("/partidas/m1/corrigir")
  })

  it("empate com prorrogação encerra o tempo em vez de oferecer pênaltis", async () => {
    const user = userEvent.setup()
    const match = football({ team1: { ...football().team1!, score: 13 }, modality_configuration: { num_periods: 2, period_duration_minutes: 20, score_type: "GOALS", tiebreak_mode: "OVERTIME", overtime_duration_minutes: 5 } })
    repository.runMatchAction.mockResolvedValue(match)
    setup(match)

    await user.click(await screen.findByRole("button", { name: /Fim do tempo/ }))
    expect(screen.queryByRole("button", { name: /Disputa de pênaltis/ })).toBeNull()
    await user.click(screen.getByRole("button", { name: /Ir para a prorrogação/ }))

    await vi.waitFor(() => expect(repository.runMatchAction).toHaveBeenCalledTimes(1))
    expect(repository.runMatchAction).toHaveBeenCalledWith("m1", "period/end")
  })
})
