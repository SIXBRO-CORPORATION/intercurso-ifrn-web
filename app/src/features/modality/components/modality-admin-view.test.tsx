import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ModalityAdminView } from "./modality-admin-view"

const listAllModalities = vi.hoisted(() => vi.fn())
const setModalityActive = vi.hoisted(() => vi.fn())
const listModalities = vi.hoisted(() => vi.fn())
vi.mock("../repositories/modality-repository", () => ({ listAllModalities, listModalities, setModalityActive }))
const activeSeason = vi.hoisted(() => ({ data: undefined as unknown }))
vi.mock("@/features/season", () => ({ useActiveSeason: () => activeSeason }))

const futsal = { modality_id: "m1", name: "Futsal", min_members: 5, max_members: 10, gender_mode: "MALE", active: true, num_periods: 2, period_durations_minutes: 20, score_type: "GOALS" }

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <ModalityAdminView />
    </QueryClientProvider>,
  )

beforeEach(() => {
  listAllModalities.mockReset()
  setModalityActive.mockReset()
  listModalities.mockReset()
  activeSeason.data = undefined
})

describe("ModalityAdminView", () => {
  it("lista com status e desativa uma modalidade ativa", async () => {
    listAllModalities.mockResolvedValue([futsal, { ...futsal, modality_id: "m2", name: "Vôlei", active: false }])
    setModalityActive.mockResolvedValue({})
    renderView()
    expect(await screen.findByText("Futsal")).toBeTruthy()
    expect(screen.getByText("Inativa")).toBeTruthy()
    expect(screen.getAllByText("2 tempos de 20 min")).toHaveLength(2)
    expect(screen.getByText("ativas").nextSibling?.textContent).toBe("1")
    await userEvent.click(screen.getByRole("button", { name: "Desativar Futsal" }))
    expect(setModalityActive).toHaveBeenCalledWith("m1", false)
  })

  it("marca as modalidades que estão na temporada ativa", async () => {
    activeSeason.data = { season_id: "s1", name: "Intercurso 2026", year: 2026 }
    listAllModalities.mockResolvedValue([futsal, { ...futsal, modality_id: "m2", name: "Vôlei" }])
    listModalities.mockResolvedValue([futsal])
    renderView()
    expect(await screen.findByRole("columnheader", { name: "Em 2026" })).toBeTruthy()
    expect(screen.getAllByLabelText("Está na temporada")).toHaveLength(1)
    expect(screen.getByText("Fora")).toBeTruthy()
    expect(screen.getByText("no Intercurso 2026").nextSibling?.textContent).toBe("1")
    expect(listModalities).toHaveBeenCalledWith("s1", expect.anything())
  })

  it("oferece o cadastro de modalidade", async () => {
    listAllModalities.mockResolvedValue([futsal])
    renderView()
    expect((await screen.findByRole("link", { name: /Nova modalidade/ })).getAttribute("href")).toBe("/modalidades/nova")
  })

  it("mostra o estado vazio quando não há modalidades", async () => {
    listAllModalities.mockResolvedValueOnce([])
    renderView()
    expect(await screen.findByText("Nenhuma modalidade cadastrada.")).toBeTruthy()
  })

  it("mostra erro quando a listagem falha", async () => {
    listAllModalities.mockRejectedValue(new Error("x"))
    renderView()
    expect(await screen.findByText("Não foi possível carregar as modalidades.")).toBeTruthy()
  })

  it("mostra a mensagem do backend quando alternar falha", async () => {
    listAllModalities.mockResolvedValue([futsal])
    setModalityActive.mockRejectedValue(new Error("x"))
    renderView()
    await userEvent.click(await screen.findByRole("button", { name: "Desativar Futsal" }))
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Não foi possível alterar a modalidade"))
  })
})
