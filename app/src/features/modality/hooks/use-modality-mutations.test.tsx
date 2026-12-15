import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useCreateModality, useSetModalityActive } from "./use-modality-mutations"

const createModality = vi.hoisted(() => vi.fn())
const setModalityActive = vi.hoisted(() => vi.fn())
vi.mock("../repositories/modality-repository", () => ({ createModality, setModalityActive }))

const setup = <T,>(hook: () => T) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const invalidate = vi.spyOn(client, "invalidateQueries")
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return { invalidate, ...renderHook(hook, { wrapper }) }
}

beforeEach(() => {
  createModality.mockReset()
  setModalityActive.mockReset()
})

describe("useCreateModality", () => {
  it("cria e invalida as listas de modalidades", async () => {
    createModality.mockResolvedValue({ modality_id: "m1" })
    const { result, invalidate } = setup(useCreateModality)
    result.current.mutate({ name: "Futsal" } as never)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(createModality.mock.calls[0][0]).toEqual({ name: "Futsal" })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["modalities"] })
  })

  it("não invalida em caso de falha", async () => {
    createModality.mockRejectedValue(new Error("falhou"))
    const { result, invalidate } = setup(useCreateModality)
    result.current.mutate({} as never)
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe("useSetModalityActive", () => {
  it("envia id e estado e invalida as listas", async () => {
    setModalityActive.mockResolvedValue({ modality_id: "m1", active: false })
    const { result, invalidate } = setup(useSetModalityActive)
    result.current.mutate({ id: "m1", active: false })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(setModalityActive).toHaveBeenCalledWith("m1", false)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["modalities"] })
  })
})
