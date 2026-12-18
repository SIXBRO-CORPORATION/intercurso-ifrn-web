import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toIsoDate } from "@/lib/iso-date"
import type { Match } from "../types/match"
import { MonitorMatchListView } from "./monitor-match-list-view"

const replace = vi.hoisted(() => vi.fn())
const search = vi.hoisted(() => ({ value: "" }))
const repository = vi.hoisted(() => ({ listMatches: vi.fn() }))
const season = vi.hoisted(() => ({ value: {} as object }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/hoje",
  useSearchParams: () => new URLSearchParams(search.value),
}))
vi.mock("../repositories/match-repository", () => repository)
vi.mock("../hooks/use-matches-live", () => ({ useMatchesLive: () => "connected" }))
vi.mock("@/features/season", () => ({ useActiveSeason: () => season.value }))
vi.mock("@/features/modality", () => ({
  useModalities: () => ({ data: [{ modality_id: "m1", name: "Futsal" }, { modality_id: "m2", name: "Vôlei" }] }),
}))

const today = toIsoDate(new Date())
const at = (time: string) => `${today}T${time}:00`
const team = (name: string) => ({ team_id: name, name, photo: null, score: 0, sets_won: null, penalty_score: null })
const match = (id: string, status: Match["status"], time: string | null, modality = "m1", names: [string, string] = ["Química", "Geologia"]): Match => ({
  match_id: id, bracket_id: null, modality_id: modality, modality_name: modality === "m1" ? "Futsal" : "Vôlei", group_name: "Grupo A", match_type: null, match_category: null,
  status, scheduled_date: time && at(time), team1: team(names[0]), team2: team(names[1]), winner_id: null, clock_seconds: null, clock_running: false, current_period: null, received_at: 0,
})
const page = (items: Match[]) => ({ items, total: items.length, page: 1, size: 100 })

function setup() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MonitorMatchListView />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  repository.listMatches.mockReset()
  replace.mockReset()
  search.value = ""
  season.value = { data: { season_id: "s1" }, isPending: false, isError: false, refetch: vi.fn() }
})

describe("MonitorMatchListView", () => {
  it("organiza o dia em ao vivo, a seguir, depois e encerradas, com link para cada partida", async () => {
    repository.listMatches.mockImplementation(async (query: URLSearchParams) =>
      page(query.get("status") === "IN_PROGRESS" ? [] : [
        match("a", "SCHEDULED", "23:00", "m1", ["Química", "Geologia"]),
        match("b", "SCHEDULED", "23:30", "m2", ["Eletrotécnica", "Informática A"]),
        match("c", "FINISHED", "07:00"),
        match("d", "IN_PROGRESS", "08:00"),
      ]),
    )
    setup()

    expect(await screen.findByRole("heading", { level: 1, name: "Hoje" })).toBeTruthy()
    const next = within(await screen.findByRole("region", { name: "A SEGUIR" }))
    expect(next.getByText("Química")).toBeTruthy()
    expect(next.getByRole("link", { name: "Abrir a mesa" }).getAttribute("href")).toBe("/partidas/a/mesa")
    expect(within(screen.getByRole("region", { name: "DEPOIS" })).getByRole("link", { name: /Eletrotécnica x Informática A/ }).getAttribute("href")).toBe("/partidas/b/mesa")
    expect(within(screen.getByRole("region", { name: "AO VIVO" })).getAllByRole("link")).toHaveLength(1)
    expect(within(screen.getByRole("region", { name: "ENCERRADAS" })).getAllByRole("link")).toHaveLength(1)
    const day = within(screen.getByRole("complementary", { name: "Seu dia" }))
    expect(day.getByText("partidas").nextSibling?.textContent).toBe("4")
    expect(day.getByText("encerradas").nextSibling?.textContent).toBe("1")
  })

  it("filtra por modalidade e situação pela URL", async () => {
    repository.listMatches.mockResolvedValue(page([match("a", "SCHEDULED", "23:00")]))
    setup()
    await userEvent.click(await screen.findByRole("button", { name: "Vôlei" }))
    expect(replace).toHaveBeenCalledWith("/hoje?modality_id=m2", { scroll: false })
    await userEvent.click(screen.getByRole("button", { name: "Finalizado" }))
    expect(replace).toHaveBeenLastCalledWith("/hoje?status=FINISHED", { scroll: false })
  })

  it("aplica o filtro de modalidade e mostra o vazio dos filtros", async () => {
    search.value = "modality_id=m2"
    repository.listMatches.mockResolvedValue(page([match("a", "SCHEDULED", "23:00", "m1")]))
    setup()
    expect(await screen.findByText("Nenhuma partida com esses filtros.")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Vôlei" }).getAttribute("aria-pressed")).toBe("true")
  })

  it("mostra o vazio do dia sem partidas", async () => {
    repository.listMatches.mockResolvedValue(page([]))
    setup()
    expect(await screen.findByText("Nenhuma partida hoje.")).toBeTruthy()
  })

  it("mostra o erro com nova tentativa", async () => {
    repository.listMatches.mockRejectedValueOnce(new Error("falha")).mockResolvedValue(page([match("a", "SCHEDULED", "23:00")]))
    setup()
    expect(await screen.findByText("Não foi possível carregar as partidas.")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }))
    expect(await screen.findByRole("region", { name: "A SEGUIR" })).toBeTruthy()
  })

  it("mostra o carregamento da temporada e o vazio sem temporada", () => {
    season.value = { data: undefined, isPending: true, isError: false }
    const { unmount } = setup()
    expect(screen.getByText("Carregando as partidas…")).toBeTruthy()
    unmount()
    season.value = { data: null, isPending: false, isError: false }
    setup()
    expect(screen.getByText("Nenhuma temporada ativa.")).toBeTruthy()
  })
})
