import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ReviewQueueView } from "./review-queue-view"

const repository = vi.hoisted(() => ({ listTeams: vi.fn(), getTeam: vi.fn(), approveTeam: vi.fn() }))
vi.mock("../repositories/team-repository", () => repository)
vi.mock("@/features/modality", () => ({
    useModalities: () => ({
        data: [{ modality_id: "m1", name: "Futsal masculino", min_members: 2, max_members: 10, gender_mode: "MALE", min_male_members: null, min_female_members: null }],
    }),
}))
const season = vi.hoisted(() => ({ value: { data: { season_id: "s1", registration_end_date: "2026-12-11T23:59:00" }, isPending: false, isError: false } as object }))
vi.mock("@/features/season", () => ({ useActiveSeason: () => season.value }))

const member = (id: string, has_donated: boolean) => ({ user_id: id, name: id, photo: null, has_donated, joined_at: null, gender: "MALE" })
const summary = (id: string, name: string, status = "SUBMITTED") => ({ team_id: id, name, modality_id: "m1", modality_name: "Futsal masculino", status, members_count: 2, season_id: "s1" })
const detail = (id: string, name: string, members: ReturnType<typeof member>[]) => ({ team_id: id, name, modality_id: "m1", modality_name: "Futsal masculino", status: "SUBMITTED", members })

function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
        <QueryClientProvider client={client}>
            <ReviewQueueView />
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    Object.values(repository).forEach((mock) => mock.mockReset())
    season.value = { data: { season_id: "s1", registration_end_date: "2026-12-11T23:59:00" }, isPending: false, isError: false }
})

describe("ReviewQueueView", () => {
    it("separa as prontas das travadas e mostra as contagens", async () => {
        repository.listTeams.mockResolvedValue([summary("a", "Química"), summary("b", "Edificações"), summary("c", "Geologia", "APPROVED")])
        repository.getTeam.mockImplementation(async (id: string) =>
            id === "a" ? detail("a", "Química", [member("x", true), member("y", true)]) : detail("b", "Edificações", [member("x", true), member("y", false)]),
        )
        setup()
        expect(await screen.findByText("Prontas para aprovar (1)")).toBeTruthy()
        expect(screen.getByText("Travadas (1)")).toBeTruthy()
        expect(screen.getByRole("tab", { name: "Analisar (2)" })).toBeTruthy()
        expect(screen.getByRole("tab", { name: "Aprovadas (1)" })).toBeTruthy()
        expect(screen.getByText(/Fecham sex, 11 dez, 23:59\. 3 equipes enviadas\./)).toBeTruthy()
        expect(screen.getByText(/doação é questão de tempo/)).toBeTruthy()
        const ready = within(screen.getByRole("region", { name: "Prontas para aprovar" }))
        expect(ready.getByRole("link", { name: /Analisar, Química/ }).getAttribute("href")).toBe("/inscricoes/a")
    })

    it("aprova as prontas em lote depois de confirmar", async () => {
        repository.listTeams.mockResolvedValue([summary("a", "Química")])
        repository.getTeam.mockResolvedValue(detail("a", "Química", [member("x", true), member("y", true)]))
        repository.approveTeam.mockResolvedValue(undefined)
        setup()
        await userEvent.click(await screen.findByRole("button", { name: "Aprovar as 1" }))
        expect(screen.getByText("Aprovar 1 equipes?")).toBeTruthy()
        await userEvent.click(screen.getByRole("button", { name: "Aprovar 1 equipes" }))
        await vi.waitFor(() => expect(repository.approveTeam).toHaveBeenCalledWith("a"))
    })

    it("mostra o vazio quando não há o que analisar", async () => {
        repository.listTeams.mockResolvedValue([summary("c", "Geologia", "APPROVED")])
        setup()
        expect(await screen.findByText("Nada para analisar")).toBeTruthy()
        expect(screen.getByText("1 equipe aprovada.")).toBeTruthy()
    })

    it("mostra o erro com nova tentativa", async () => {
        repository.listTeams.mockRejectedValue(new Error("falhou"))
        setup()
        expect(await screen.findByText("Não foi possível carregar as inscrições.")).toBeTruthy()
        expect(screen.getByRole("button", { name: /Tentar de novo/ })).toBeTruthy()
    })
})
