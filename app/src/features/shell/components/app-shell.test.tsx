import { fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { setViewMode } from "../hooks/use-view-mode"
import { AppShell } from "./app-shell"

const state = vi.hoisted(() => ({
  pathname: "/partidas",
  auth: { status: "anonymous", user: null } as { status: string; user: { userId?: string; name: string; role: string } | null },
}))

vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => state.auth }))
vi.mock("@/features/team", () => ({ useTeams: () => ({ data: [{ team_id: "t1", name: "Info A", photo: null, modality_name: "Futsal" }] }) }))
vi.mock("@/features/season", () => ({ useActiveSeason: () => ({ data: { name: "Intercurso 2026" } }) }))

beforeEach(() => {
  state.pathname = "/partidas"
  state.auth = { status: "anonymous", user: null }
  setViewMode("monitor", "")
})

const renderShell = () => render(<AppShell>conteúdo</AppShell>)
const nav = () => within(screen.getByRole("navigation", { name: "Principal" }))
const names = () => nav().getAllByRole("link").map((link) => link.textContent)

describe("AppShell", () => {
  it("visitante vê só as rotas públicas, com a atual marcada em subcaminho", () => {
    state.pathname = "/partidas/abc"
    renderShell()

    expect(names()).toEqual(["Jogos", "Tabela", "Você"])
    expect(nav().getByRole("link", { name: "Jogos" }).getAttribute("aria-current")).toBe("page")
    expect(screen.getByText("Intercurso 2026")).toBeTruthy()
    expect(screen.getAllByRole("link", { name: /Entrar com SUAP/ }).length).toBeGreaterThan(0)
    expect(nav().getByRole("link", { name: "Você" }).getAttribute("href")).toBe("/login")
    expect(screen.queryByText("Info A")).toBeNull()
  })

  it("aluno ganha o link para o perfil", () => {
    state.auth = { status: "authenticated", user: { userId: "pedro", name: "Pedro", role: "USER" } }
    renderShell()

    expect(names()).toEqual(["Jogos", "Tabela", "Atividade", "Você"])
    expect(screen.queryByRole("link", { name: /Entrar/ })).toBeNull()
    expect(screen.getAllByRole("link", { name: "Perfil" })[0].getAttribute("href")).toBe("/perfil")
    expect(screen.getByText("Info A")).toBeTruthy()
  })

  it("enquanto a sessão carrega, o menu mostra o esqueleto de todos os itens", () => {
    state.auth = { status: "loading", user: null }
    const { container } = renderShell()

    expect(nav().queryAllByRole("link")).toHaveLength(0)
    expect(container.querySelectorAll("nav[aria-label=Principal] > div[aria-hidden]")).toHaveLength(4)
  })

  const monitorNames = () =>
    within(screen.getByRole("navigation", { name: "Navegação do monitor" })).getAllByRole("link").map((link) => link.textContent)

  it("monitor começa no painel do monitor, mesmo em rota pública", () => {
    state.auth = { status: "authenticated", user: { userId: "maria", name: "Maria", role: "MONITOR" } }
    renderShell()

    expect(monitorNames()).toEqual(["Hoje", "Partidas", "Inscrições", "Chaves", "Temporada", "Modalidades"])
    expect(screen.getByText("MONITOR")).toBeTruthy()
    expect(screen.getByText("Monitor")).toBeTruthy()
    expect(screen.queryByText("Info A")).toBeNull()
  })

  it.each(["/partidas/abc/mesa", "/partidas/abc/corrigir"])("em %s o item Hoje fica marcado", (pathname) => {
    state.pathname = pathname
    state.auth = { status: "authenticated", user: { userId: "maria", name: "Maria", role: "MONITOR" } }
    renderShell()

    const monitorNav = within(screen.getByRole("navigation", { name: "Navegação do monitor" }))
    expect(monitorNav.getByRole("link", { name: "Hoje" }).getAttribute("aria-current")).toBe("page")
  })

  it("marca a rota atual no menu do monitor", () => {
    state.pathname = "/temporadas/abc"
    state.auth = { status: "authenticated", user: { userId: "maria", name: "Maria", role: "MONITOR" } }
    renderShell()

    expect(screen.getAllByRole("link", { name: "Temporada" })[0].getAttribute("aria-current")).toBe("page")
    expect(screen.getByRole("link", { name: "Ver como aluno" }).getAttribute("href")).toBe("/partidas")
  })

  it("Ctrl+clique e outra conta não trocam a visão", () => {
    state.auth = { status: "authenticated", user: { userId: "maria", name: "Maria", role: "MONITOR" } }
    const view = renderShell()

    fireEvent.click(screen.getByRole("link", { name: "Ver como aluno" }), { ctrlKey: true })
    expect(monitorNames()).toContain("Hoje")

    fireEvent.click(screen.getByRole("link", { name: "Ver como aluno" }))
    state.auth = { status: "authenticated", user: { userId: "ana", name: "Ana", role: "ADMIN" } }
    view.rerender(<AppShell>conteúdo</AppShell>)
    expect(monitorNames()).toContain("Hoje")
  })

  it("só os botões Ver como trocam a visão", () => {
    state.auth = { status: "authenticated", user: { userId: "ana", name: "Ana", role: "ADMIN" } }
    const view = renderShell()

    fireEvent.click(screen.getByRole("link", { name: "Ver como aluno" }))
    expect(names()).toEqual(["Jogos", "Tabela", "Atividade", "Você"])
    expect(screen.getByText("Info A")).toBeTruthy()

    state.pathname = "/usuarios"
    view.rerender(<AppShell>conteúdo</AppShell>)
    expect(names()).toEqual(["Jogos", "Tabela", "Atividade", "Você"])

    fireEvent.click(screen.getByRole("link", { name: "Ver como monitor" }))
    expect(monitorNames()).toContain("Usuários")
  })

  it("aluno não vê os botões de visão", () => {
    state.auth = { status: "authenticated", user: { userId: "pedro", name: "Pedro", role: "USER" } }
    renderShell()

    expect(screen.queryByRole("link", { name: /Ver como/ })).toBeNull()
  })
})
