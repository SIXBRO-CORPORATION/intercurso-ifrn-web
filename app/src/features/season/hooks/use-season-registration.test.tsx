import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useCloseRegistration, useEditSeasonDates, useReopenRegistration } from "./use-season-registration"

const editSeasonDates = vi.hoisted(() => vi.fn())
const closeSeasonRegistration = vi.hoisted(() => vi.fn())
const reopenSeasonRegistration = vi.hoisted(() => vi.fn())
vi.mock("../repositories/season-repository", () => ({ editSeasonDates, closeSeasonRegistration, reopenSeasonRegistration }))

const setup = <T,>(useHook: () => T) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const invalidate = vi.spyOn(client, "invalidateQueries")
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return { invalidate, ...renderHook(useHook, { wrapper }) }
}

beforeEach(() => {
  editSeasonDates.mockReset()
  closeSeasonRegistration.mockReset()
  reopenSeasonRegistration.mockReset()
})

describe("useEditSeasonDates", () => {
  it("envia o id e os campos e invalida as consultas de temporada", async () => {
    editSeasonDates.mockResolvedValue({ season_id: "s1" })
    const { result, invalidate } = setup(() => useEditSeasonDates("s1"))
    const input = { registration_end_date: "2026-03-25T23:59", reason: "Feriado" }
    result.current.mutate(input)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(editSeasonDates).toHaveBeenCalledWith("s1", input)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["season"] })
  })

  it("expõe o erro e não invalida em caso de falha", async () => {
    editSeasonDates.mockRejectedValue(new Error("falhou"))
    const { result, invalidate } = setup(() => useEditSeasonDates("s1"))
    result.current.mutate({ registration_end_date: "2026-03-25T23:59" })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe("useCloseRegistration", () => {
  it("encerra as inscrições do id e invalida as consultas de temporada", async () => {
    closeSeasonRegistration.mockResolvedValue({ season_id: "s1" })
    const { result, invalidate } = setup(() => useCloseRegistration("s1"))
    result.current.mutate()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(closeSeasonRegistration).toHaveBeenCalledWith("s1")
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["season"] })
  })

  it("não invalida em caso de falha", async () => {
    closeSeasonRegistration.mockRejectedValue(new Error("falhou"))
    const { result, invalidate } = setup(() => useCloseRegistration("s1"))
    result.current.mutate()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe("useReopenRegistration", () => {
  it("envia a nova data de encerramento e invalida as consultas de temporada", async () => {
    reopenSeasonRegistration.mockResolvedValue({ season_id: "s1" })
    const { result, invalidate } = setup(() => useReopenRegistration("s1"))
    result.current.mutate("2026-04-01T23:59")
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(reopenSeasonRegistration).toHaveBeenCalledWith("s1", "2026-04-01T23:59")
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["season"] })
  })

  it("não invalida em caso de falha", async () => {
    reopenSeasonRegistration.mockRejectedValue(new Error("falhou"))
    const { result, invalidate } = setup(() => useReopenRegistration("s1"))
    result.current.mutate("2026-04-01T23:59")
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
  })
})
