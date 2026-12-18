import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { RetrospectiveView } from "./retrospective-view"

const hooks = vi.hoisted(() => ({ useCampus: vi.fn(), useMine: vi.fn() }))
vi.mock("../hooks/use-retrospective", () => hooks)
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => ({ status: "authenticated", user: { gender: null } }) }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

const campus = { season: { id: "s1", name: "Intercurso 2026", year: 2026 }, matches: 42, points: 318, viewers: 612, champions: [], courses: [] }

afterEach(cleanup)

describe("RetrospectiveView", () => {
  it("mostra os números do campus a quem não jogou nem viu nada", () => {
    hooks.useCampus.mockReturnValue({ data: campus })
    hooks.useMine.mockReturnValue({ data: { athlete: null, supporter: { watched: 0, finals_watched: 0, finals: 5, course: null } } })
    render(<RetrospectiveView />)
    expect(screen.getByRole("heading", { name: "Intercurso 2026 em números" })).toBeTruthy()
    expect(screen.queryByRole("region", { name: "Retrospectiva" })).toBeNull()
  })
})
