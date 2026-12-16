import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { clearSession, getSnapshot, setSession } from "@/core/auth/session-store"
import { useCreateTeam } from "./use-create-team"

const createTeam = vi.hoisted(() => vi.fn())
vi.mock("../repositories/team-repository", () => ({ createTeam }))

const user = { userId: "u1", name: "Ana", email: null, matricula: "20231011", role: "USER", atleta: false, gender: null }

const setup = () => {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return renderHook(() => useCreateTeam(), { wrapper })
}

beforeEach(() => {
  createTeam.mockReset()
  clearSession()
  setSession(user)
})

describe("useCreateTeam", () => {
  it("marca o criador como atleta na sessão, como o backend faz", async () => {
    createTeam.mockResolvedValue({})
    const { result } = setup()
    result.current.mutate({} as never)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(getSnapshot().user?.atleta).toBe(true)
  })

  it("não marca quando a criação falha", async () => {
    createTeam.mockRejectedValue(new Error("400"))
    const { result } = setup()
    result.current.mutate({} as never)
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(getSnapshot().user?.atleta).toBe(false)
  })
})
