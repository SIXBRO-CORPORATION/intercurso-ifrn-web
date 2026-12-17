import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { useCreateUser, useUpdateUser } from "./use-user-mutations"

const createUser = vi.hoisted(() => vi.fn())
const updateUser = vi.hoisted(() => vi.fn())
vi.mock("../repositories/user-repository", () => ({ createUser, updateUser }))

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{children}</QueryClientProvider>
)

describe("mutações de usuário", () => {
  it("useCreateUser envia os dados e devolve o usuário", async () => {
    createUser.mockResolvedValue({ user_id: "u1" })
    const { result } = renderHook(useCreateUser, { wrapper })
    act(() => result.current.mutate({ name: "Ana Lima", cpf: "12345678901", matricula: "1", role: "ADMIN" }))
    await waitFor(() => expect(result.current.data).toEqual({ user_id: "u1" }))
    expect(createUser.mock.calls[0][0]).toMatchObject({ name: "Ana Lima", role: "ADMIN" })
  })

  it("useUpdateUser expõe o erro do repositório", async () => {
    const error = new Error("falhou")
    updateUser.mockRejectedValue(error)
    const { result } = renderHook(useUpdateUser, { wrapper })
    act(() => result.current.mutate({ user_id: "u1", active: false }))
    await waitFor(() => expect(result.current.error).toBe(error))
  })
})

describe("lista de usuários", () => {
  it.each([
    ["criar", useCreateUser, createUser],
    ["editar", useUpdateUser, updateUser],
  ] as const)("%s invalida a lista", async (_, hook, repository) => {
    repository.mockResolvedValue({ user_id: "u1" })
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, "invalidateQueries")
    const { result } = renderHook(hook as typeof useCreateUser, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> })
    act(() => result.current.mutate({} as never))
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["users"] }))
  })
})
