import { describe, expect, it } from "vitest"
import { canAccess, findRoute } from "./match-route"
import { ROUTES } from "./route-registry"

describe("findRoute", () => {
  it("casa caminho estático", () => {
    expect(findRoute("/partidas")).toBe(ROUTES.matches)
    expect(findRoute("/")).toBe(ROUTES.home)
  })

  it("casa segmento dinâmico com exatamente um segmento", () => {
    expect(findRoute("/partidas/42")).toBe(ROUTES.match)
    expect(findRoute("/partidas/42/extra")).toBeUndefined()
    expect(findRoute("/convite/abc")).toBe(ROUTES.teamInvite)
    expect(findRoute("/equipes/t1")).toBe(ROUTES.team)
  })

  it("ignora barra final", () => {
    expect(findRoute("/partidas/")).toBe(ROUTES.matches)
    expect(findRoute("/partidas/7/")).toBe(ROUTES.match)
  })

  it("não casa caminho não registrado", () => {
    expect(findRoute("/admin")).toBeUndefined()
    expect(findRoute("/equipes/t1/extra")).toBeUndefined()
    expect(findRoute("/convite")).toBeUndefined()
    expect(findRoute("/convite/abc/extra")).toBeUndefined()
    expect(findRoute("/perfil/a/b")).toBeUndefined()
  })
})

describe("canAccess", () => {
  it("libera rota pública para qualquer um", () => {
    expect(canAccess("public", undefined)).toBe(true)
  })

  it("exige papel mínimo", () => {
    const monitor = { minRole: "MONITOR" } as const
    expect(canAccess(monitor, "USER")).toBe(false)
    expect(canAccess(monitor, "MONITOR")).toBe(true)
    expect(canAccess(monitor, "ADMIN")).toBe(true)
  })

  it("nega anônimo em rota protegida", () => {
    expect(canAccess({ minRole: "USER" }, undefined)).toBe(false)
  })
})
