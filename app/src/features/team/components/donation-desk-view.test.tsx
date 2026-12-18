import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { DonationDeskView } from "./donation-desk-view"

const repository = vi.hoisted(() => ({ listTeams: vi.fn(), getTeam: vi.fn(), confirmMemberDonation: vi.fn() }))
vi.mock("../repositories/team-repository", () => repository)
vi.mock("@/features/season", () => ({ useActiveSeason: () => ({ data: { season_id: "s1" }, isPending: false, isError: false }) }))

const member = (user_id: string, name: string, has_donated = false) => ({ user_id, name, photo: null, has_donated, joined_at: null })
const summary = (id: string, name: string, status: string) => ({ team_id: id, name, modality_id: "m1", modality_name: "Futsal", status, members_count: 2 })

function setup() {
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <DonationDeskView />
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    Object.values(repository).forEach((mock) => mock.mockReset())
    repository.listTeams.mockResolvedValue([summary("a", "Edificações", "SUBMITTED"), summary("b", "Química", "APPROVED")])
    repository.getTeam.mockImplementation(async (id: string) =>
        id === "a"
            ? { team_id: "a", name: "Edificações", modality_name: "Futsal", status: "SUBMITTED", members: [member("1", "Marina Duarte"), member("2", "Helena Barros", true)] }
            : { team_id: "b", name: "Química", modality_name: "Futsal", status: "APPROVED", members: [member("3", "Marina Costa")] },
    )
    repository.confirmMemberDonation.mockResolvedValue(undefined)
})

describe("DonationDeskView", () => {
    it("lista as pendentes, busca pelo nome e confirma com Enter", async () => {
        setup()
        expect(await screen.findByText("Doações pendentes (2)")).toBeTruthy()
        expect(screen.getByText("equipe já aprovada")).toBeTruthy()
        await userEvent.type(screen.getByLabelText("Digite o nome de quem está entregando"), "marina d{Enter}")
        await vi.waitFor(() => expect(repository.confirmMemberDonation).toHaveBeenCalledWith("a", "1"))
        expect(await screen.findByText("Doação de Marina Duarte confirmada")).toBeTruthy()
    })

    it("escolhe com as setas e confirma o resultado marcado", async () => {
        setup()
        await userEvent.type(await screen.findByLabelText("Digite o nome de quem está entregando"), "marina{ArrowDown}{Enter}")
        await vi.waitFor(() => expect(repository.confirmMemberDonation).toHaveBeenCalledWith("a", "1"))
    })

    it("avisa quando ninguém com esse nome está pendente", async () => {
        setup()
        await userEvent.type(await screen.findByLabelText("Digite o nome de quem está entregando"), "zzz")
        expect(screen.getByText("Ninguém com esse nome pendente")).toBeTruthy()
    })

    it("mostra o erro de carregamento", async () => {
        repository.listTeams.mockRejectedValue(new Error("x"))
        setup()
        expect(await screen.findByText("Não foi possível carregar as doações.")).toBeTruthy()
    })
})
