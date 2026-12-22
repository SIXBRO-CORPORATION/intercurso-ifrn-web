import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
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
  setViewMode("admin", "")
})

const renderShell = () => render(<AppShell>conteúdo</AppShell>)
const nav = () => within(screen.getByRole("navigation", { name: "Principal" }))
const names = () => nav().getAllByRole("link").map((link) => link.textContent)

describe("AppShell", () => {
  it("visitante vê só as rotas públicas, com a atual marcada em subcaminho", () => {
    state.pathname = "/partidas/abc"
    renderShell()

    expect(names()).toEqual(["Início", "Jogos", "Tabela", "Você"])
    expect(nav().getByRole("link", { name: "Jogos" }).getAttribute("aria-current")).toBe("page")
    expect(screen.getByText("Intercurso 2026")).toBeTruthy()
    expect(screen.getAllByRole("link", { name: /Entrar com SUAP/ }).length).toBeGreaterThan(0)
    expect(nav().getByRole("link", { name: "Você" }).getAttribute("href")).toBe("/login")
    expect(screen.queryByText("Info A")).toBeNull()
  })

  it("aluno ganha o link para o perfil", () => {
    state.auth = { status: "authenticated", user: { userId: "pedro", name: "Pedro", role: "USER" } }
    renderShell()

    expect(names()).toEqual(["Início", "Jogos", "Tabela", "Atividade", "Você"])
    expect(screen.queryByRole("link", { name: /Entrar/ })).toBeNull()
    expect(screen.getAllByRole("link", { name: "Perfil" })[0].getAttribute("href")).toBe("/perfil")
    expect(screen.getByText("Info A")).toBeTruthy()
  })

  it("enquanto a sessão carrega, o menu mostra o esqueleto de todos os itens", () => {
    state.auth = { status: "loading", user: null }
    const { container } = renderShell()

    expect(nav().queryAllByRole("link")).toHaveLength(0)
    expect(container.querySelectorAll("nav[aria-label=Principal] > div[aria-hidden]")).toHaveLength(5)
  })

  const panelNames = (label: "monitor" | "admin") =>
    within(screen.getByRole("navigation", { name: `Navegação do ${label}` })).getAllByRole("link").map((link) => link.textContent)
  const signIn = (userId: string, role: string) => {
    state.auth = { status: "authenticated", user: { userId, name: userId, role } }
  }
  const choose = async (option: RegExp) => {
    await userEvent.click(screen.getByRole("button", { name: /Visualizar como/ }))
    await userEvent.click(screen.getByRole("menuitemradio", { name: option }))
  }

  it("monitor comum fica no painel do monitor, sem a troca de visão", () => {
    signIn("maria", "MONITOR")
    renderShell()

    expect(panelNames("monitor")).toEqual(["Hoje", "Inscrições", "Chaves"])
    expect(screen.getByText("MONITOR")).toBeTruthy()
    expect(screen.getByText("Monitor, Pau dos Ferros")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Visualizar como/ })).toBeNull()
    expect(screen.queryByText("Info A")).toBeNull()
  })

  it.each(["/partidas/abc/mesa", "/partidas/abc/corrigir"])("em %s o item Hoje fica marcado", (pathname) => {
    state.pathname = pathname
    signIn("maria", "MONITOR")
    renderShell()

    const nav = within(screen.getByRole("navigation", { name: "Navegação do monitor" }))
    expect(nav.getByRole("link", { name: "Hoje" }).getAttribute("aria-current")).toBe("page")
  })

  it("admin começa como admin, com a rota atual marcada", () => {
    state.pathname = "/temporadas/abc"
    signIn("ana", "ADMIN")
    renderShell()

    expect(panelNames("admin")).toEqual(["Hoje", "Inscrições", "Chaves", "Temporada", "Modalidades", "Usuários"])
    expect(screen.getByText("ADMIN")).toBeTruthy()
    expect(screen.getByText("Admin, Pau dos Ferros")).toBeTruthy()
    expect(screen.getAllByRole("link", { name: "Temporada" })[0].getAttribute("aria-current")).toBe("page")
  })

  it("admin troca a visão pelo menu e volta pelo aviso", async () => {
    signIn("ana", "ADMIN")
    renderShell()

    await choose(/^Aluno/)
    expect(names()).toEqual(["Início", "Jogos", "Tabela", "Atividade", "Você"])
    expect(screen.getByText("Info A")).toBeTruthy()
    expect(screen.getByRole("status").textContent).toContain("Você está vendo como aluno")

    await choose(/^Monitor/)
    expect(panelNames("monitor")).toEqual(["Hoje", "Inscrições", "Chaves"])

    await choose(/^Aluno/)
    fireEvent.click(screen.getByRole("link", { name: "Voltar para Admin" }))
    expect(panelNames("admin")).toContain("Temporada")
    expect(screen.queryByRole("status")).toBeNull()
  })

  it("a escolha de uma conta não vale para outra", () => {
    setViewMode("student", "maria")
    signIn("ana", "ADMIN")
    renderShell()

    expect(panelNames("admin")).toContain("Hoje")
  })

  it("aluno não vê a troca nem o aviso", () => {
    signIn("pedro", "USER")
    renderShell()

    expect(screen.queryByRole("button", { name: /Visualizar como/ })).toBeNull()
    expect(screen.queryByRole("status")).toBeNull()
  })
})
