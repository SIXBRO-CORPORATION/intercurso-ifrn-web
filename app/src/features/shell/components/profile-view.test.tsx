import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { setViewMode } from "../hooks/use-view-mode"
import { ProfileView } from "./profile-view"

const push = vi.hoisted(() => ({ disablePush: vi.fn() }))
vi.mock("@/features/notifications", () => push)

const auth = vi.hoisted(() => ({ current: {} as { status: string; user: unknown; logout: () => void } }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => auth.current }))

const user = { userId: "u1", name: "Ana", email: "ana@escolar.ifrn.edu.br", matricula: "20231011", role: "MONITOR", atleta: false, gender: null }

beforeEach(() => {
  auth.current = { status: "authenticated", user, logout: vi.fn() }
  setViewMode("admin", "")
})

describe("ProfileView", () => {
  it("mostra nome, papel, matrícula, e-mail e condição de atleta", () => {
    render(<ProfileView />)
    expect(screen.getByText("Ana")).toBeTruthy()
    expect(screen.getByText("Monitor", { selector: "span" })).toBeTruthy()
    const values = screen.getAllByRole("definition").map((node) => node.textContent)
    expect(values).toEqual(["20231011", "ana@escolar.ifrn.edu.br", "Não"])
  })

  it("leva aos avisos e desliga o push deste navegador antes de sair", async () => {
    const logout = vi.fn()
    auth.current = { status: "authenticated", user, logout }
    push.disablePush.mockRejectedValue(new Error("offline"))
    render(<ProfileView />)
    expect(screen.getByRole("link", { name: /Avisos/ }).getAttribute("href")).toBe("/perfil/avisos")
    await userEvent.click(screen.getByRole("button", { name: /Sair/ }))
    await waitFor(() => expect(logout).toHaveBeenCalled())
    expect(push.disablePush.mock.invocationCallOrder[0]).toBeLessThan(logout.mock.invocationCallOrder[0])
  })

  it("os atalhos seguem a visão escolhida", () => {
    const { rerender } = render(<ProfileView />)
    expect(screen.getByRole("link", { name: "Hoje" })).toBeTruthy()
    expect(screen.queryByRole("link", { name: "Jogos" })).toBeNull()

    auth.current = { status: "authenticated", user: { ...user, role: "ADMIN" }, logout: vi.fn() }
    act(() => setViewMode("student", "u1"))
    rerender(<ProfileView />)
    expect(screen.getByRole("link", { name: "Jogos" })).toBeTruthy()
    expect(screen.queryByRole("link", { name: "Hoje" })).toBeNull()
  })

  it("mostra carregamento enquanto a sessão não foi resolvida", () => {
    auth.current = { status: "loading", user: null, logout: vi.fn() }
    render(<ProfileView />)
    expect(screen.getByRole("status").textContent).toContain("Carregando perfil")
  })

  it("mostra erro quando não há usuário", () => {
    auth.current = { status: "anonymous", user: null, logout: vi.fn() }
    render(<ProfileView />)
    expect(screen.getByRole("alert").textContent).toContain("Não foi possível carregar seu perfil")
  })
})
