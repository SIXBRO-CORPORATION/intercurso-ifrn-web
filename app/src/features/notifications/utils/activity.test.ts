import { describe, expect, it } from "vitest"
import { duringClass } from "./activity"

describe("duringClass", () => {
  const monday = new Date(2026, 11, 14, 13)

  it("vale de segunda a sexta, das 7h às 12h de hoje", () => {
    expect(duringClass("2026-12-14T09:00:00", monday)).toBe(true)
    expect(duringClass("2026-12-14T12:00:00", monday)).toBe(false)
    expect(duringClass("2026-12-13T09:00:00", monday)).toBe(false)
    expect(duringClass("2026-12-12T09:00:00", new Date(2026, 11, 12, 13))).toBe(false)
  })
})
