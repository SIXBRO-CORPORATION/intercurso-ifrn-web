import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useBracket, useBracketMatches, useBrackets } from "./use-brackets"

const listBrackets = vi.hoisted(() => vi.fn())
const getBracket = vi.hoisted(() => vi.fn())
const listBracketMatches = vi.hoisted(() => vi.fn())
vi.mock("../repositories/bracket-repository", () => ({ listBrackets, getBracket, listBracketMatches }))

const setup = <T,>(hook: () => T) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return renderHook(hook, { wrapper })
}

beforeEach(() => {
  listBrackets.mockReset()
  getBracket.mockReset()
  listBracketMatches.mockReset()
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
