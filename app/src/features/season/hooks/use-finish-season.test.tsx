import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useFinishSeason } from "./use-finish-season"

const finishSeason = vi.hoisted(() => vi.fn())
vi.mock("../repositories/season-repository", () => ({ finishSeason }))

const setup = () => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const invalidate = vi.spyOn(client, "invalidateQueries")
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return { invalidate, ...renderHook(() => useFinishSeason("s1"), { wrapper }) }
}

describe("useFinishSeason", () => {
  beforeEach(() => {
    finishSeason.mockReset()
  })

  it("envia o id e o nome de confirmação e invalida as consultas de temporada", async () => {
    finishSeason.mockResolvedValue({ season_id: "s1" })
    const { result, invalidate } = setup()
    result.current.mutate("Intercurso 2026")
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(finishSeason).toHaveBeenCalledWith("s1", "Intercurso 2026")
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["season"] })
  })

  it("expõe o erro e não invalida em caso de falha", async () => {
    finishSeason.mockRejectedValue(new Error("falhou"))
    const { result, invalidate } = setup()
    result.current.mutate("x")
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
  })
})
