import { renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { useMyProfile } from "./use-my-profile"

const auth = vi.hoisted(() => ({ current: {} as { status: string; user: unknown } }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => auth.current }))

const user = { userId: "u1", name: "Ana", email: null, matricula: "20231011", role: "USER", atleta: false, gender: null }
const run = (status: string, value: unknown) => {
  auth.current = { status, user: value }
  return renderHook(() => useMyProfile()).result.current
}

describe("useMyProfile", () => {
  it("carregando enquanto a sessão não foi resolvida", () => {
    expect(run("loading", null)).toEqual({ status: "loading" })
  })

  it("erro quando não há usuário na sessão", () => {
    expect(run("anonymous", null)).toEqual({ status: "error" })
  })

  it("entrega o usuário e os campos a partir da sessão", () => {
    const profile = run("authenticated", user)
    expect(profile).toMatchObject({ status: "success", user })
    expect(profile.status === "success" && profile.fields.map((field) => field.label)).toEqual(["Matrícula", "E-mail", "Atleta"])
  })
})
