// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { savePendingFollow, takePendingFollow } from "./pending-action-storage"

afterEach(() => {
  sessionStorage.clear()
  vi.useRealTimers()
})

describe("ação pendente", () => {
  it("devolve o jogo uma única vez", () => {
    savePendingFollow("m1")
    expect(takePendingFollow("m1")).toBe(true)
    expect(takePendingFollow("m1")).toBe(false)
  })

  it("não serve para outro jogo", () => {
    savePendingFollow("m1")
    expect(takePendingFollow("m2")).toBe(false)
  })

  it("vence depois de dez minutos", () => {
    vi.useFakeTimers()
    savePendingFollow("m1")
    vi.advanceTimersByTime(11 * 60_000)
    expect(takePendingFollow("m1")).toBe(false)
  })

  it("ignora conteúdo que não é uma ação conhecida", () => {
    sessionStorage.setItem("intercurso:pending-action", '{"type":"delete-all","id":"m1"}')
    expect(takePendingFollow("m1")).toBe(false)
  })
})
