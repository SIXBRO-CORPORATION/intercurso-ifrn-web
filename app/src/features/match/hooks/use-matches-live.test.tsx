import { renderHook, act } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useMatchesLive } from "./use-matches-live"

const connectRealtime = vi.hoisted(() => vi.fn())
vi.mock("@/infrastructure/realtime/realtime-client", () => ({ connectRealtime }))

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
)

describe("useMatchesLive", () => {
  beforeEach(() => {
    connectRealtime.mockReset()
    connectRealtime.mockReturnValue(() => {})
  })

  it("assina o canal da temporada e devolve o status da conexão", () => {
    const { result } = renderHook(() => useMatchesLive("s1"), { wrapper })
    expect(connectRealtime.mock.calls[0][0].channel).toEqual({ type: "season", id: "s1" })
    expect(result.current).toBe("connecting")

    act(() => connectRealtime.mock.calls[0][0].onStatus("reconnecting"))
    expect(result.current).toBe("reconnecting")
  })
})
