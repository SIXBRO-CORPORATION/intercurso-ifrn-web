import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { BracketView } from "./bracket-view"

const useActiveSeason = vi.hoisted(() => vi.fn())
const listBrackets = vi.hoisted(() => vi.fn())
const getBracket = vi.hoisted(() => vi.fn())
vi.mock("@/features/season", () => ({ useActiveSeason }))
vi.mock("../repositories/bracket-repository", () => ({ listBrackets, getBracket }))

const summary = (id: string, name: string) => ({ bracket_id: id, modality_name: name })
const detail = {
  groups: [{ group_id: "g1", name: "Grupo A", teams: [{ team_id: "t1", team_name: "Info A", points: 3 }] }],
  matches: [
    { match_id: "x1", match_category: "KNOCKOUT", round_name: "Final", round_order: 1, team1_name: "Info A", team2_name: null },
  ],
}

const renderView = (initialId?: string) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <BracketView initialId={initialId} />
    </QueryClientProvider>,
  )

beforeEach(() => {
  useActiveSeason.mockReset()
  listBrackets.mockReset()
  getBracket.mockReset()
  useActiveSeason.mockReturnValue({ isPending: false, isError: false, data: { season_id: "s1" } })
})

describe("BracketView", () => {
  it("mostra grupos e confrontos com link para a partida", async () => {
    listBrackets.mockResolvedValue([summary("b1", "Futsal")])
    getBracket.mockResolvedValue(detail)
    renderView()
    expect(await screen.findByText("Grupo A")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Info A x A definir/ }).getAttribute("href")).toBe("/partidas/x1")
  })

  it("abre o chaveamento pedido e cai no primeiro se o id não existir", async () => {
    listBrackets.mockResolvedValue([summary("b1", "Futsal"), summary("b2", "Vôlei")])
    getBracket.mockResolvedValue(detail)
    const { unmount } = renderView("b2")
    await screen.findByText("Grupo A")
    expect(getBracket.mock.calls.map((call) => call[0])).toEqual(["b2"])
    unmount()
    getBracket.mockClear()
    renderView("nao-existe")
    await screen.findByText("Grupo A")
    expect(getBracket.mock.calls.map((call) => call[0])).toEqual(["b1"])
  })

  it("troca de modalidade", async () => {
    listBrackets.mockResolvedValue([summary("b1", "Futsal"), summary("b2", "Vôlei")])
    getBracket.mockResolvedValue(detail)
    renderView()
    await userEvent.click(await screen.findByRole("button", { name: "Vôlei" }))
    expect(getBracket.mock.calls.some((call) => call[0] === "b2")).toBe(true)
  })

  it("trata vazio e erro", async () => {
    listBrackets.mockResolvedValue([])
    const { unmount } = renderView()
    expect(await screen.findByText("Nenhum chaveamento disponível.")).toBeTruthy()
    unmount()
    listBrackets.mockRejectedValue(new Error("x"))
    renderView()
    expect(await screen.findByText("Não foi possível carregar o chaveamento.")).toBeTruthy()
  })
})
