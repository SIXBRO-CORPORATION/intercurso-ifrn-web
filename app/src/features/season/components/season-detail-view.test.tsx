import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SeasonDetail } from "../schemas/season-schema"
import { SeasonDetailView } from "./season-detail-view"

const base: SeasonDetail = {
  season_id: "s1",
  name: "Intercurso 2026",
  year: 2026,
  status: "DRAFT",
  active: false,
  modality_ids: ["m1"],
  rules_document: "https://x/regulamento-2026.pdf",
  registration_start_date: "2026-12-01T08:00:00",
  registration_end_date: "2026-12-12T23:59:00",
  total_teams_created: 53,
  total_teams_submitted: 48,
  total_teams_approved: 42,
}
const state = vi.hoisted(() => ({ detail: {} as SeasonDetail }))
vi.mock("../hooks/use-seasons", () => ({ useSeason: () => ({ isPending: false, isError: false, data: state.detail }) }))
vi.mock("../hooks/use-pending-matches", () => ({ usePendingMatches: () => ({ isPending: false, isError: false, data: 0 }) }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => ({ user: { userId: "ana", role: "ADMIN" } }) }))
vi.mock("@/features/bracket", () => ({ useBrackets: () => ({ data: [] }) }))
vi.mock("@/features/modality", () => ({
  useModalities: () => ({ isPending: false, isError: false, data: [{ modality_id: "m1", name: "Futsal", min_members: 5, max_members: 10 }] }),
}))

const renderView = (root = false) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SeasonDetailView id="s1" root={root} />
    </QueryClientProvider>,
  )

beforeEach(() => {
  state.detail = { ...base }
})

describe("SeasonDetailView", () => {
  it("rascunho: status, fases, checklist de abertura, datas, modalidades e regulamento", () => {
    renderView()
    expect(screen.getByRole("heading", { level: 1, name: "Intercurso 2026" })).toBeTruthy()
    expect(screen.getByText("2026, 1 modalidade. Só os monitores veem o rascunho.")).toBeTruthy()
    const phases = within(screen.getByRole("list", { name: "Fases da temporada" }))
    expect(phases.getByText("AGORA").parentElement?.textContent).toBe("RascunhoAGORA")
    expect(screen.getByText("Datas definidas: 1 a 12 dez")).toBeTruthy()
    expect(screen.getByText("ter, 1 dez, 08:00")).toBeTruthy()
    expect(screen.getByText("5 a 10 atletas")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Regulamento" }).getAttribute("href")).toBe("https://x/regulamento-2026.pdf")
    expect(screen.getByRole("link", { name: /Ver como aluno/ })).toBeTruthy()
  })

  it("inscrições abertas: equipes e ação de fechar", async () => {
    state.detail = { ...base, status: "REGISTRATION_OPEN" }
    renderView()
    expect(screen.getByText("criadas").nextSibling?.textContent).toBe("53")
    expect(screen.getByText("6 em análise e 5 ainda em rascunho.")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Fechar agora" }))
    expect(within(screen.getByRole("dialog")).getByRole("heading", { name: "Fechar as inscrições?" })).toBeTruthy()
  })

  it("abre a edição das datas no cartão", async () => {
    renderView()
    await userEvent.click(screen.getByRole("button", { name: "Editar datas" }))
    expect(screen.getByRole("form", { name: "Datas das inscrições" })).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }))
    expect(screen.queryByRole("form", { name: "Datas das inscrições" })).toBeNull()
  })

  it("rascunho: Adiar abertura abre a edição das datas", async () => {
    renderView()
    await userEvent.click(screen.getByRole("button", { name: "Adiar abertura" }))
    expect(screen.getByRole("form", { name: "Datas das inscrições" })).toBeTruthy()
  })

  it("só mostra Voltar quando não é a entrada do menu", () => {
    const { unmount } = renderView()
    expect(screen.getByRole("link", { name: /Temporadas/ }).getAttribute("href")).toBe("/temporadas")
    unmount()
    renderView(true)
    expect(screen.queryByRole("link", { name: /Temporadas/ })).toBeNull()
  })

  it("em andamento: leva ao modo de encerrar e volta", async () => {
    state.detail = { ...base, status: "IN_PROGRESS" }
    renderView()
    await userEvent.click(screen.getByRole("button", { name: "Encerrar temporada" }))
    expect(screen.getByRole("heading", { level: 1, name: "Encerrar o Intercurso 2026?" })).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Temporada" }))
    expect(screen.getByRole("heading", { level: 1, name: "Intercurso 2026" })).toBeTruthy()
  })

  it("omite o regulamento quando não há documento", () => {
    state.detail = { ...base, rules_document: null }
    renderView()
    expect(screen.queryByRole("link", { name: "Regulamento" })).toBeNull()
    expect(screen.getByText("Regulamento não anexado")).toBeTruthy()
  })
})
