import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SeasonDetail } from "../schemas/season-schema"
import { FinishSeasonPanel } from "./finish-season-panel"
import { RegistrationPanel } from "./registration-panel"
import { SeasonStats } from "./season-stats"

const repo = vi.hoisted(() => ({ finishSeason: vi.fn(), countPendingMatches: vi.fn(), editSeasonDates: vi.fn(), closeSeasonRegistration: vi.fn(), reopenSeasonRegistration: vi.fn() }))
vi.mock("../repositories/season-repository", () => repo)

const season: SeasonDetail = {
  season_id: "s1",
  name: "Intercurso 2026",
  year: 2026,
  status: "REGISTRATION_OPEN",
  active: true,
  registration_start_date: "2026-03-01T12:00:00Z",
  registration_end_date: "2026-03-10T12:00:00Z",
  modality_ids: [],
  total_teams_created: 8,
  total_teams_submitted: 5,
  total_teams_approved: 3,
}

const renderUi = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{ui}</QueryClientProvider>)

beforeEach(() => Object.values(repo).forEach((fn) => fn.mockReset()))

describe("SeasonStats", () => {
  it("mostra criadas, submetidas e aprovadas", () => {
    renderUi(<SeasonStats season={season} />)
    expect(screen.getByText("Equipes criadas").previousSibling?.textContent).toBe("8")
    expect(screen.getByText("Submetidas").previousSibling?.textContent).toBe("5")
    expect(screen.getByText("Aprovadas").previousSibling?.textContent).toBe("3")
  })
})

describe("RegistrationPanel", () => {
  it("encerra as inscrições só depois da confirmação", async () => {
    repo.closeSeasonRegistration.mockResolvedValue({})
    renderUi(<RegistrationPanel season={season} />)
    await userEvent.click(screen.getByRole("button", { name: "Encerrar inscrições" }))
    expect(repo.closeSeasonRegistration).not.toHaveBeenCalled()
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Encerrar inscrições" }))
    await waitFor(() => expect(repo.closeSeasonRegistration).toHaveBeenCalledWith("s1"))
  })

  it("desabilita reabrir e mostra o motivo quando as inscrições estão abertas", () => {
    renderUi(<RegistrationPanel season={season} />)
    expect((screen.getByRole("button", { name: "Reabrir inscrições" }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText("As inscrições já estão abertas.")).toBeTruthy()
  })

  it("exige nova data para reabrir e a envia ao backend", async () => {
    repo.reopenSeasonRegistration.mockResolvedValue({})
    renderUi(<RegistrationPanel season={{ ...season, status: "REGISTRATION_CLOSED" }} />)
    await userEvent.click(screen.getByRole("button", { name: "Reabrir inscrições" }))
    const dialog = within(screen.getByRole("dialog"))
    const confirm = dialog.getByRole("button", { name: "Reabrir inscrições" }) as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
    await userEvent.type(dialog.getByLabelText("Novo encerramento"), "2099-04-01T10:00")
    await userEvent.click(confirm)
    await waitFor(() => expect(repo.reopenSeasonRegistration).toHaveBeenCalledWith("s1", "2099-04-01T10:00"))
  })

  it("salva só as datas alteradas, com o motivo", async () => {
    repo.editSeasonDates.mockResolvedValue({})
    renderUi(<RegistrationPanel season={season} />)
    const end = screen.getByLabelText("Encerramento")
    await userEvent.clear(end)
    await userEvent.type(end, "2026-03-20T10:00")
    await userEvent.type(screen.getByLabelText(/Motivo/), "Chuva")
    await userEvent.click(screen.getByRole("button", { name: "Salvar datas" }))
    await waitFor(() => expect(repo.editSeasonDates).toHaveBeenCalledWith("s1", { registration_end_date: "2026-03-20T10:00", reason: "Chuva" }))
  })

  it("avisa quando nada mudou", async () => {
    renderUi(<RegistrationPanel season={season} />)
    await userEvent.click(screen.getByRole("button", { name: "Salvar datas" }))
    expect(await screen.findByText("Informe ao menos uma data para atualizar.")).toBeTruthy()
    expect(repo.editSeasonDates).not.toHaveBeenCalled()
  })
})

describe("FinishSeasonPanel", () => {
  const running = { ...season, status: "IN_PROGRESS" as const }

  it("bloqueia com o motivo quando há partidas pendentes", async () => {
    repo.countPendingMatches.mockResolvedValue(2)
    renderUi(<FinishSeasonPanel season={running} />)
    expect(await screen.findByText(/2 partidas pendentes/)).toBeTruthy()
    expect((screen.getByRole("button", { name: "Finalizar temporada" }) as HTMLButtonElement).disabled).toBe(true)
  })

  it("só confirma com o nome exato da temporada", async () => {
    repo.countPendingMatches.mockResolvedValue(0)
    repo.finishSeason.mockResolvedValue({})
    renderUi(<FinishSeasonPanel season={running} />)
    await userEvent.click(await screen.findByRole("button", { name: "Finalizar temporada" }))
    const dialog = within(screen.getByRole("dialog"))
    expect(dialog.getByText(/não pode ser desfeita/)).toBeTruthy()
    const confirm = dialog.getByRole("button", { name: "Finalizar temporada" }) as HTMLButtonElement
    await userEvent.type(dialog.getByLabelText(/Digite/), "intercurso 2026")
    expect(confirm.disabled).toBe(true)
    await userEvent.clear(dialog.getByLabelText(/Digite/))
    await userEvent.type(dialog.getByLabelText(/Digite/), "Intercurso 2026")
    await userEvent.click(confirm)
    await waitFor(() => expect(repo.finishSeason).toHaveBeenCalledWith("s1", "Intercurso 2026"))
  })

  it("mostra a mensagem do backend quando finalizar falha", async () => {
    repo.countPendingMatches.mockResolvedValue(0)
    repo.finishSeason.mockRejectedValue(new Error("x"))
    renderUi(<FinishSeasonPanel season={running} />)
    await userEvent.click(await screen.findByRole("button", { name: "Finalizar temporada" }))
    await userEvent.type(screen.getByLabelText(/Digite/), "Intercurso 2026")
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Finalizar temporada" }))
    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível finalizar a temporada")
  })

  it("mostra a temporada como finalizada", () => {
    renderUi(<FinishSeasonPanel season={{ ...season, status: "FINISHED" }} />)
    expect(screen.getByText("Temporada finalizada.")).toBeTruthy()
  })
})
