import { render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { AppShell } from "./app-shell"

const state = vi.hoisted(() => ({
  pathname: "/partidas",
  auth: { status: "anonymous", user: null } as { status: string; user: { name: string; role: string } | null },
}))

vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => state.auth }))
vi.mock("@/features/team", () => ({ useTeams: () => ({ data: [{ team_id: "t1", name: "Info A", photo: null, modality_name: "Futsal" }] }) }))
vi.mock("@/features/season", () => ({ useActiveSeason: () => ({ data: { name: "Intercurso 2026" } }) }))

beforeEach(() => {
  state.pathname = "/partidas"
  state.auth = { status: "anonymous", user: null }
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
    state.auth = { status: "authenticated", user: { name: "Pedro", role: "USER" } }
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
    expect(container.querySelectorAll("nav[aria-label=Principal] > div[aria-hidden]")).toHaveLength(8)
  })

  it("nas rotas do monitor, o menu vira o painel do monitor", () => {
    state.pathname = "/temporadas/abc"
    state.auth = { status: "authenticated", user: { name: "Maria", role: "MONITOR" } }
    renderShell()

    const monitorNav = within(screen.getByRole("navigation", { name: "Navegação do monitor" }))
    expect(monitorNav.getAllByRole("link").map((link) => link.textContent)).toEqual(["Hoje", "Partidas", "Inscrições", "Chaves", "Temporada", "Modalidades"])
    expect(monitorNav.getByRole("link", { name: "Temporada" }).getAttribute("aria-current")).toBe("page")
    expect(screen.getByText("MONITOR")).toBeTruthy()
    expect(screen.getAllByRole("link", { name: /Ver como aluno/ })[0].getAttribute("href")).toBe("/partidas")
    expect(screen.getByText("Monitor, Pau dos Ferros")).toBeTruthy()
    expect(screen.queryByText("Info A")).toBeNull()
  })

  it.each(["/partidas/abc/mesa", "/partidas/abc/corrigir"])("em %s o item Hoje fica marcado", (pathname) => {
    state.pathname = pathname
    state.auth = { status: "authenticated", user: { name: "Maria", role: "MONITOR" } }
    renderShell()

    const monitorNav = within(screen.getByRole("navigation", { name: "Navegação do monitor" }))
    expect(monitorNav.getByRole("link", { name: "Hoje" }).getAttribute("aria-current")).toBe("page")
  })

  it("monitor vê também modalidades e temporadas", () => {
    state.auth = { status: "authenticated", user: { name: "Maria", role: "MONITOR" } }
    renderShell()

    expect(names()).toEqual(["Jogos", "Tabela", "Atividade", "Inscrições", "Modalidades", "Temporadas", "Você"])
  })

  it("só o admin vê Usuários", () => {
    state.auth = { status: "authenticated", user: { name: "Ana", role: "ADMIN" } }
    renderShell()

    expect(names()).toEqual(["Jogos", "Tabela", "Atividade", "Inscrições", "Modalidades", "Temporadas", "Usuários", "Você"])
  })

  it("o painel do monitor leva o admin a Usuários", () => {
    state.pathname = "/usuarios"
    state.auth = { status: "authenticated", user: { name: "Ana", role: "ADMIN" } }
    renderShell()

    const monitorNav = within(screen.getByRole("navigation", { name: "Navegação do monitor" }))
    expect(monitorNav.getByRole("link", { name: "Usuários" }).getAttribute("aria-current")).toBe("page")
  })
})
