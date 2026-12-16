import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ProfileView } from "./profile-view"

const auth = vi.hoisted(() => ({ current: {} as { status: string; user: unknown; logout: () => void } }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => auth.current }))

const user = { userId: "u1", name: "Ana", email: "ana@escolar.ifrn.edu.br", matricula: "20231011", role: "MONITOR", atleta: false, gender: null }

beforeEach(() => {
  auth.current = { status: "authenticated", user, logout: vi.fn() }
})

describe("ProfileView", () => {
  it("mostra nome, papel, matrícula, e-mail e condição de atleta", () => {
    render(<ProfileView />)
    expect(screen.getByText("Ana")).toBeTruthy()
    expect(screen.getByText("Monitor", { selector: "span" })).toBeTruthy()
    const values = screen.getAllByRole("definition").map((node) => node.textContent)
    expect(values).toEqual(["20231011", "ana@escolar.ifrn.edu.br", "Não"])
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
