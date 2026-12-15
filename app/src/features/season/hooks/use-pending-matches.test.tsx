import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { usePendingMatches } from "./use-pending-matches"

const countPendingMatches = vi.hoisted(() => vi.fn())
vi.mock("../repositories/season-repository", () => ({ countPendingMatches }))

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
)

describe("usePendingMatches", () => {
  beforeEach(() => {
    countPendingMatches.mockReset()
  })

  it("consulta a contagem da temporada", async () => {
    countPendingMatches.mockResolvedValue(3)
    const { result } = renderHook(() => usePendingMatches("s1", true), { wrapper })
    await waitFor(() => expect(result.current.data).toBe(3))
    expect(countPendingMatches.mock.calls[0][0]).toBe("s1")
  })

  it("não consulta quando desabilitado", () => {
    renderHook(() => usePendingMatches("s1", false), { wrapper })
    expect(countPendingMatches).not.toHaveBeenCalled()
  })
})
