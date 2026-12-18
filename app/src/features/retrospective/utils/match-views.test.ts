// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { syncMatchViews } from "./match-views"

const repository = vi.hoisted(() => ({ recordViews: vi.fn() }))
vi.mock("../repositories/retrospective-repository", () => repository)

beforeEach(() => {
  repository.recordViews.mockReset()
})
afterEach(() => localStorage.clear())

describe("syncMatchViews", () => {
  it("guarda no navegador o que o visitante viu e envia no login", async () => {
    await syncMatchViews("m1", false)
    await syncMatchViews("m1", false)
    expect(repository.recordViews).not.toHaveBeenCalled()

    await syncMatchViews("m2", true)
    expect(repository.recordViews).toHaveBeenCalledWith(["m1", "m2"])
    await syncMatchViews(null, true)
    expect(repository.recordViews).toHaveBeenCalledTimes(1)
  })

  it("mantém o que não conseguiu enviar", async () => {
    repository.recordViews.mockRejectedValueOnce(new Error("offline"))
    await syncMatchViews("m1", true)
    await syncMatchViews(null, true)
    expect(repository.recordViews).toHaveBeenLastCalledWith(["m1"])
  })
})
