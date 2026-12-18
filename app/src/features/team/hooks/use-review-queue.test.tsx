import { renderHook, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { useDonationDesk } from "./use-review-queue"

vi.mock("../repositories/team-repository", () => ({
    listTeams: async () => [
        { team_id: "ok", status: "SUBMITTED" },
        { team_id: "ruim", status: "APPROVED" },
    ],
    getTeam: async (id: string) => {
        if (id === "ruim") throw new Error("500")
        return { team_id: id }
    },
}))

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>

describe("useDonationDesk", () => {
    it("uma equipe com erro não derruba a tela: segue com as demais e conta a que faltou", async () => {
        const { result } = renderHook(() => useDonationDesk("s1"), { wrapper })
        await waitFor(() => expect(result.current.missing).toBe(1))
        expect(result.current).toMatchObject({ pending: false, failed: false, details: [{ team_id: "ok" }] })
    })
})
