import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SeasonDetail } from "../schemas/season-schema"
import { FinishSeasonView } from "./finish-season-view"
import { CloseRegistrationDialog, DatesForm, ReopenRegistrationDialog } from "./registration-controls"

const repo = vi.hoisted(() => ({ finishSeason: vi.fn(), countPendingMatches: vi.fn(), editSeasonDates: vi.fn(), closeSeasonRegistration: vi.fn(), reopenSeasonRegistration: vi.fn() }))
vi.mock("../repositories/season-repository", () => repo)
const brackets = vi.hoisted(() => ({ data: [] as { status: string }[] }))
vi.mock("@/features/bracket", () => ({ useBrackets: () => ({ data: brackets.data }) }))

const season: SeasonDetail = {
  season_id: "s1",
  name: "Intercurso 2026",
  year: 2026,
  status: "REGISTRATION_OPEN",
  active: true,
  registration_start_date: "2026-03-01T12:00:00Z",
  registration_end_date: "2026-03-10T12:00:00Z",
  modality_ids: [],
  total_teams_created: 53,
  total_teams_submitted: 48,
  total_teams_approved: 42,
}

const renderUi = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{ui}</QueryClientProvider>)

beforeEach(() => {
  Object.values(repo).forEach((fn) => fn.mockReset())
  brackets.data = []
})

describe("CloseRegistrationDialog", () => {
  it("mostra a contagem das equipes e fecha ao confirmar", async () => {
    repo.closeSeasonRegistration.mockResolvedValue({})
    const onClose = vi.fn()
    renderUi(<CloseRegistrationDialog season={season} onClose={onClose} />)
    const dialog = within(screen.getByRole("dialog"))
    expect(dialog.getByText("não enviadas").previousSibling?.textContent).toBe("5")
    expect(dialog.getByText("As 6 em análise continuam: você ainda pode aprovar.")).toBeTruthy()
    await userEvent.click(dialog.getByRole("button", { name: "Fechar inscrições" }))
    await waitFor(() => expect(repo.closeSeasonRegistration).toHaveBeenCalledWith("s1"))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })
})

describe("ReopenRegistrationDialog", () => {
  it("exige nova data, mostra o aviso e a envia ao backend", async () => {
    repo.reopenSeasonRegistration.mockResolvedValue({})
    renderUi(<ReopenRegistrationDialog season={{ ...season, status: "REGISTRATION_CLOSED" }} onClose={vi.fn()} />)
    const dialog = within(screen.getByRole("dialog"))
    const confirm = dialog.getByRole("button", { name: /Reabrir inscrições/ }) as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
    await userEvent.type(dialog.getByLabelText(/Até quando/), "2099-04-01T10:00")
    expect(dialog.getByText(/Inscrições reabertas até .*, 1 abr, 10:00\./)).toBeTruthy()
    await userEvent.click(confirm)
    await waitFor(() => expect(repo.reopenSeasonRegistration).toHaveBeenCalledWith("s1", "2099-04-01T10:00"))
  })
})

describe("DatesForm", () => {
  it("com inscrições abertas, só o fechamento muda e vai com o motivo", async () => {
    repo.editSeasonDates.mockResolvedValue({})
    renderUi(<DatesForm season={season} onDone={vi.fn()} />)
    expect(screen.queryByLabelText("Inscrições abrem")).toBeNull()
    const end = screen.getByLabelText("Fecham")
    await userEvent.clear(end)
    await userEvent.type(end, "2026-03-20T10:00")
    await userEvent.type(screen.getByLabelText(/Motivo/), "Chuva")
    await userEvent.click(screen.getByRole("button", { name: "Salvar datas" }))
    await waitFor(() => expect(repo.editSeasonDates).toHaveBeenCalledWith("s1", { registration_end_date: "2026-03-20T10:00", reason: "Chuva" }))
  })

  it("avisa quando nada mudou", async () => {
    renderUi(<DatesForm season={season} onDone={vi.fn()} />)
    await userEvent.click(screen.getByRole("button", { name: "Salvar datas" }))
    expect(await screen.findByText("Informe ao menos uma data para atualizar.")).toBeTruthy()
    expect(repo.editSeasonDates).not.toHaveBeenCalled()
  })
})

describe("FinishSeasonView", () => {
  const running = { ...season, status: "IN_PROGRESS" as const }

  it("bloqueia com o motivo quando há partidas pendentes", async () => {
    repo.countPendingMatches.mockResolvedValue(2)
    renderUi(<FinishSeasonView season={running} onBack={vi.fn()} />)
    expect(await screen.findByText("2 partidas pendentes")).toBeTruthy()
    expect(screen.getByText(/Há 2 partidas pendentes/)).toBeTruthy()
    expect((screen.getByRole("button", { name: "Encerrar a temporada" }) as HTMLButtonElement).disabled).toBe(true)
  })

  it("mostra quantas chaves já foram encerradas", async () => {
    brackets.data = [{ status: "FINISHED" }, { status: "ACTIVE" }]
    repo.countPendingMatches.mockResolvedValue(0)
    renderUi(<FinishSeasonView season={running} onBack={vi.fn()} />)
    expect(await screen.findByText("1 de 2 chaves encerradas")).toBeTruthy()
  })

  it("só confirma com o nome exato da temporada", async () => {
    repo.countPendingMatches.mockResolvedValue(0)
    repo.finishSeason.mockResolvedValue({})
    const onBack = vi.fn()
    renderUi(<FinishSeasonView season={running} onBack={onBack} />)
    const input = await screen.findByLabelText(/digite o nome da temporada/)
    const confirm = screen.getByRole("button", { name: "Encerrar a temporada" }) as HTMLButtonElement
    await userEvent.type(input, "intercurso 2026")
    expect(confirm.disabled).toBe(true)
    await userEvent.clear(input)
    await userEvent.type(input, "Intercurso 2026")
    await userEvent.click(confirm)
    await waitFor(() => expect(repo.finishSeason).toHaveBeenCalledWith("s1", "Intercurso 2026"))
    await waitFor(() => expect(onBack).toHaveBeenCalled())
  })

  it("mostra a mensagem do backend quando encerrar falha", async () => {
    repo.countPendingMatches.mockResolvedValue(0)
    repo.finishSeason.mockRejectedValue(new Error("x"))
    renderUi(<FinishSeasonView season={running} onBack={vi.fn()} />)
    await userEvent.type(await screen.findByLabelText(/digite o nome da temporada/), "Intercurso 2026")
    await userEvent.click(screen.getByRole("button", { name: "Encerrar a temporada" }))
    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível finalizar a temporada")
  })
})
