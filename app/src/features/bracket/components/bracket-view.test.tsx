import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { BracketView } from "./bracket-view"

const useActiveSeason = vi.hoisted(() => vi.fn())
const listBrackets = vi.hoisted(() => vi.fn())
const getBracket = vi.hoisted(() => vi.fn())
const changes = vi.hoisted(() => ({ resortBracket: vi.fn(), drawKnockoutStage: vi.fn(), updateBracketMatch: vi.fn(), deleteBracketMatch: vi.fn() }))
const auth = vi.hoisted(() => ({ role: "USER" as string | undefined }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => ({ user: auth.role ? { role: auth.role } : null }) }))
vi.mock("@/features/season", () => ({ useActiveSeason }))
const myTeams = vi.hoisted(() => ({ data: [] as { team_id: string }[] }))
vi.mock("@/features/team", () => ({ useTeams: () => myTeams }))
vi.mock("../repositories/bracket-repository", () => ({ listBrackets, getBracket, ...changes }))

const summary = (id: string, name: string) => ({ bracket_id: id, modality_name: name })
const detail = {
  bracket_id: "b1",
  status: "ACTIVE",
  format: "GROUP_STAGE_KNOCKOUT",
  total_matches: 1,
  finished_matches: 0,
  started_matches: 0,
  available_actions: ["resort"],
  groups: [{ group_id: "g1", name: "Grupo A", teams: [{ team_id: "t1", team_name: "Info A", points: 3 }] }],
  matches: [
    { match_id: "x1", status: "SCHEDULED", team1_id: "t1", team2_id: null, match_category: "KNOCKOUT", round_name: "Final", round_order: 1, team1_name: "Info A", team2_name: null },
  ],
}

const renderView = (initialId?: string) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <BracketView initialId={initialId} />
    </QueryClientProvider>,
  )

beforeEach(() => {
  auth.role = "USER"
  myTeams.data = []
  localStorage.clear()
  useActiveSeason.mockReset()
  listBrackets.mockReset()
  getBracket.mockReset()
  Object.values(changes).forEach((fn) => fn.mockReset())
  useActiveSeason.mockReturnValue({ isPending: false, isError: false, data: { season_id: "s1" } })
})

describe("BracketView", () => {
  it("mostra grupos e confrontos com link para a partida", async () => {
    listBrackets.mockResolvedValue([summary("b1", "Futsal")])
    getBracket.mockResolvedValue(detail)
    renderView()
    expect(await screen.findByText("Grupo A")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Info A.*A definir/ }).getAttribute("href")).toBe("/partidas/x1")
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

  it("visitante não vê os controles do monitor", async () => {
    listBrackets.mockResolvedValue([summary("b1", "Futsal")])
    getBracket.mockResolvedValue(detail)
    renderView()
    await screen.findByText("Grupo A")
    expect(screen.queryByRole("button", { name: "Sortear de novo" })).toBeNull()
    expect(screen.queryByRole("button", { name: /Editar/ })).toBeNull()
    expect(screen.queryByRole("link", { name: /Criar chaveamento/ })).toBeNull()
  })

  describe("situação na tabela", () => {
    const row = (team_id: string, name: string, extra = {}) => ({ team_id, team_name: name, points: 6, wins: 2, draws: 0, losses: 0, ...extra })
    const drawn = {
      ...detail,
      groups: [{ group_id: "g1", name: "Grupo A", teams: [row("t1", "Info A", { tiebreak_criterion: "HEAD_TO_HEAD" }), row("t2", "Edifícios")] }],
      matches: [{ ...detail.matches[0], team2_id: "t2", team2_name: "Edifícios" }],
    }

    beforeEach(() => listBrackets.mockResolvedValue([summary("b1", "Futsal")]))

    it("explica o desempate com o critério e a ordem completa", async () => {
      getBracket.mockResolvedValue({ ...drawn, matches: [] })
      renderView()
      await userEvent.click(await screen.findByRole("button", { name: "Por que Info A ficou à frente" }))
      const dialog = within(screen.getByRole("dialog"))
      expect(dialog.getByText("Decidiu: Confronto direto")).toBeTruthy()
      expect(dialog.getAllByRole("listitem")).toHaveLength(8)
    })

    it("não fala em desempate antes de as equipes jogarem", async () => {
      const unplayed = { points: 0, wins: 0, tiebreak_criterion: "DRAW_LOTS" }
      getBracket.mockResolvedValue({ ...drawn, matches: [], groups: [{ ...drawn.groups[0], teams: [row("t1", "Info A", unplayed), row("t2", "Edifícios", unplayed)] }] })
      renderView()
      expect(await screen.findByRole("rowheader", { name: /Info A/ })).toBeTruthy()
      expect(screen.queryByRole("button", { name: /ficou à frente/ })).toBeNull()
    })

    it("concorda a fase no plural no aviso de eliminação", async () => {
      myTeams.data = [{ team_id: "t2" }]
      const lost = { ...drawn.matches[0], round_name: "Quartas de final", status: "FINISHED", winner_id: "t1" }
      getBracket.mockResolvedValue({ ...drawn, matches: [lost] })
      renderView()
      expect(await screen.findByRole("heading", { name: "Edifícios parou nas Quartas de final" })).toBeTruthy()
    })

    it("revela o sorteio um a um e lembra na visita seguinte", async () => {
      getBracket.mockResolvedValue(drawn)
      const { unmount } = renderView()
      expect(await screen.findByText("A sortear")).toBeTruthy()
      expect(screen.queryByRole("link", { name: /Info A.*Edifícios/ })).toBeNull()
      await userEvent.click(screen.getByRole("button", { name: "Revelar o primeiro" }))
      await userEvent.click(screen.getByRole("button", { name: "Ver a chave" }))
      expect(screen.getByRole("link", { name: /Info A.*Edifícios/ })).toBeTruthy()
      unmount()
      renderView()
      expect(await screen.findByRole("link", { name: /Info A.*Edifícios/ })).toBeTruthy()
      expect(screen.queryByRole("button", { name: "Revelar o primeiro" })).toBeNull()
    })

    it("avisa a equipe eliminada e mostra a campeã quando termina", async () => {
      myTeams.data = [{ team_id: "t2" }]
      const final = { ...drawn.matches[0], match_type: "FINAL", status: "FINISHED", team1_score: 2, team2_score: 1, winner_id: "t1" }
      getBracket.mockResolvedValue({ ...drawn, matches: [final] })
      renderView()
      expect(await screen.findByRole("heading", { name: "Edifícios parou na Final" })).toBeTruthy()
      expect(screen.getByRole("heading", { name: "Campeã: Info A" })).toBeTruthy()
    })
  })

  describe("monitor", () => {
    beforeEach(() => {
      auth.role = "MONITOR"
      listBrackets.mockResolvedValue([summary("b1", "Futsal")])
      getBracket.mockResolvedValue(detail)
    })

    it("re-sorteia só depois da confirmação", async () => {
      changes.resortBracket.mockResolvedValue({})
      renderView()
      await userEvent.click(await screen.findByRole("button", { name: "Sortear de novo" }))
      expect(changes.resortBracket).not.toHaveBeenCalled()
      await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sortear de novo" }))
      await waitFor(() => expect(changes.resortBracket.mock.calls[0]?.[0]).toBe("b1"))
    })

    it("mostra o motivo quando o sorteio do mata-mata está bloqueado", async () => {
      renderView()
      expect((await screen.findByRole("button", { name: "Sortear mata-mata" }) as HTMLButtonElement).disabled).toBe(true)
      expect(screen.getByText(/O mata-mata deste chaveamento já foi sorteado|Não há partidas de mata-mata|fase de grupos ainda não/)).toBeTruthy()
    })

    it("edita a partida enviando só o que mudou", async () => {
      changes.updateBracketMatch.mockResolvedValue({})
      renderView()
      await userEvent.click(await screen.findByRole("button", { name: /Editar/ }))
      const dialog = within(screen.getByRole("dialog"))
      expect((dialog.getByRole("button", { name: "Salvar partida" }) as HTMLButtonElement).disabled).toBe(true)
      await userEvent.type(dialog.getByLabelText(/Local/), "Ginásio")
      await userEvent.click(dialog.getByRole("button", { name: "Salvar partida" }))
      await waitFor(() => expect(changes.updateBracketMatch.mock.calls[0]?.[0]).toEqual({ matchId: "x1", team1Id: undefined, team2Id: undefined, scheduledDate: undefined, location: "Ginásio" }))
    })

    it("exclui a partida com confirmação e mostra o erro do backend", async () => {
      changes.deleteBracketMatch.mockRejectedValue(new Error("x"))
      renderView()
      await userEvent.click(await screen.findByRole("button", { name: /Excluir/ }))
      await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Excluir partida" }))
      expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível processar o chaveamento")
    })

    it("bloqueia a edição de partida que já começou", async () => {
      getBracket.mockResolvedValue({ ...detail, matches: [{ ...detail.matches[0], status: "IN_PROGRESS" }] })
      renderView()
      expect(((await screen.findByRole("button", { name: /Editar/ })) as HTMLButtonElement).disabled).toBe(true)
    })

    it("oferece a criação de chaveamento", async () => {
      renderView()
      expect((await screen.findByRole("link", { name: /Criar chaveamento/ })).getAttribute("href")).toBe("/chaveamento/novo")
    })
  })
})
