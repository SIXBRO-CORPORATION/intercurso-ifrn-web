import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useBracket, useBracketMatches, useBracketPreview, useBrackets, useCreateBracket } from "./use-brackets"

const listBrackets = vi.hoisted(() => vi.fn())
const getBracket = vi.hoisted(() => vi.fn())
const listBracketMatches = vi.hoisted(() => vi.fn())
const previewBracket = vi.hoisted(() => vi.fn())
const createBracket = vi.hoisted(() => vi.fn())
const push = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }))
vi.mock("../repositories/bracket-repository", () => ({ listBrackets, getBracket, listBracketMatches, previewBracket, createBracket }))

const setup = <T,>(hook: () => T) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return renderHook(hook, { wrapper })
}

beforeEach(() => {
  listBrackets.mockReset()
  getBracket.mockReset()
  listBracketMatches.mockReset()
  previewBracket.mockReset()
  createBracket.mockReset()
  push.mockReset()
})

describe("useBrackets", () => {
  it("lista os chaveamentos da temporada", async () => {
    listBrackets.mockResolvedValue([{ bracket_id: "b1" }])
    const { result } = setup(() => useBrackets("s1"))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(listBrackets.mock.calls[0][0]).toBe("s1")
  })

  it("não busca sem temporada", () => {
    const { result } = setup(() => useBrackets(undefined))
    expect(result.current.fetchStatus).toBe("idle")
    expect(listBrackets).not.toHaveBeenCalled()
  })
})

describe("useBracket", () => {
  it("busca o detalhe e fica parado sem id", async () => {
    getBracket.mockResolvedValue({ bracket_id: "b1" })
    const { result } = setup(() => useBracket("b1"))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const idle = setup(() => useBracket(undefined))
    expect(idle.result.current.fetchStatus).toBe("idle")
    expect(getBracket).toHaveBeenCalledTimes(1)
  })
})

describe("useBracketMatches", () => {
  it("busca as partidas e fica parado sem id", async () => {
    listBracketMatches.mockResolvedValue([])
    const { result } = setup(() => useBracketMatches("b1"))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const idle = setup(() => useBracketMatches(undefined))
    expect(idle.result.current.fetchStatus).toBe("idle")
    expect(listBracketMatches).toHaveBeenCalledTimes(1)
  })
})

describe("useBracketPreview", () => {
  it("busca a sugestão da modalidade e formato", async () => {
    previewBracket.mockResolvedValue({ team_count: 5 })
    const { result } = setup(() => useBracketPreview("m1", "KNOCKOUT"))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(previewBracket.mock.calls[0][0]).toEqual({ modalityId: "m1", format: "KNOCKOUT" })
  })

  it("fica parado sem modalidade ou sem formato", () => {
    expect(setup(() => useBracketPreview(undefined, "KNOCKOUT")).result.current.fetchStatus).toBe("idle")
    expect(setup(() => useBracketPreview("m1", undefined)).result.current.fetchStatus).toBe("idle")
    expect(previewBracket).not.toHaveBeenCalled()
  })

  it("não repete a consulta quando o backend recusa", async () => {
    previewBracket.mockRejectedValue(new Error("400"))
    const { result } = setup(() => useBracketPreview("m1", "KNOCKOUT"))
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(previewBracket).toHaveBeenCalledTimes(1)
  })
})

describe("useCreateBracket", () => {
  it("cria o bracket, invalida os dados e vai para ele", async () => {
    createBracket.mockResolvedValue({ bracket_id: "b1" })
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, "invalidateQueries")
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
    const { result } = renderHook(() => useCreateBracket(), { wrapper })
    const input = { modalityId: "m1", format: "KNOCKOUT" as const }
    result.current.mutate(input)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(createBracket.mock.calls[0][0]).toEqual(input)
    expect(result.current.data).toEqual({ bracket_id: "b1" })
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey)
    expect(keys).toEqual(expect.arrayContaining([["brackets"], ["season"], ["matches"]]))
    expect(push).toHaveBeenCalledWith("/chaveamento?bracket=b1")
  })

  it("expõe o erro sem invalidar nada", async () => {
    createBracket.mockRejectedValue(new Error("400"))
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, "invalidateQueries")
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
    const { result } = renderHook(() => useCreateBracket(), { wrapper })
    result.current.mutate({ modalityId: "m1", format: "KNOCKOUT" })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
  })
})

describe("useCreateBracket com o preview na tela", () => {
  it("não refaz o preview, que o backend passaria a recusar", async () => {
    previewBracket.mockResolvedValue({ team_count: 5 })
    createBracket.mockResolvedValue({ bracket_id: "b1" })
    const { result } = setup(() => ({ preview: useBracketPreview("m1", "KNOCKOUT"), create: useCreateBracket() }))
    await waitFor(() => expect(result.current.preview.isSuccess).toBe(true))
    result.current.create.mutate({ modalityId: "m1", format: "KNOCKOUT" })
    await waitFor(() => expect(result.current.create.isSuccess).toBe(true))
    expect(previewBracket).toHaveBeenCalledTimes(1)
  })
})
