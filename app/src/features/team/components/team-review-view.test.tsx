import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { TeamReviewView } from "./team-review-view"

const repository = vi.hoisted(() => ({
    getTeam: vi.fn(),
    approveTeam: vi.fn(),
    rejectTeam: vi.fn(),
    confirmMemberDonation: vi.fn(),
    removeTeamMember: vi.fn(),
    setTeamCaptain: vi.fn(),
    leaveTeam: vi.fn(),
    deleteTeam: vi.fn(),
    regenerateTeamInvite: vi.fn(),
    returnTeamToDraft: vi.fn(),
}))
vi.mock("../repositories/team-repository", () => repository)
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }))
vi.mock("@/features/modality", () => ({
    useModalities: () => ({ data: [{ modality_id: "m1", min_members: 2, max_members: 10, gender_mode: "MALE", min_male_members: null, min_female_members: null }] }),
}))

const member = (user_id: string, name: string, has_donated: boolean, extra: object = {}) => ({ user_id, name, photo: null, has_donated, joined_at: null, gender: "MALE", ...extra })
const makeTeam = (overrides: Partial<TeamDetail> = {}): TeamDetail => ({
    team_id: "t1",
    name: "Informática B",
    modality_id: "m1",
    modality_name: "Futsal masculino",
    status: "SUBMITTED",
    owner_id: "u1",
    submitted_at: "2026-12-09T10:00:00",
    members: [member("u1", "Thiago Freitas", true), member("u2", "Enzo Medeiros", false)],
    ...overrides,
})

function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
        <QueryClientProvider client={client}>
            <TeamReviewView teamId="t1" />
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    Object.values(repository).forEach((mock) => mock.mockReset())
    repository.approveTeam.mockResolvedValue(undefined)
    repository.rejectTeam.mockResolvedValue(undefined)
    repository.confirmMemberDonation.mockResolvedValue(undefined)
    repository.removeTeamMember.mockResolvedValue(undefined)
})

describe("TeamReviewView", () => {
    it("bloqueia Aprovar e lista quem falta doar", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup()
        expect(await screen.findByRole("heading", { name: "Informática B" })).toBeTruthy()
        expect(screen.getByText("Faltam as doações de Enzo Medeiros.")).toBeTruthy()
        expect((screen.getByRole("button", { name: "Aprovar" }) as HTMLButtonElement).disabled).toBe(true)
    })

    it("confirma a doação de um integrante depois de confirmar no diálogo", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup()
        await userEvent.click(await screen.findByRole("button", { name: /Confirmar doação, Enzo Medeiros/ }))
        expect(screen.getByText("Confirmar a doação de Enzo Medeiros?")).toBeTruthy()
        await userEvent.click(screen.getByRole("button", { name: "Confirmar doação" }))
        await vi.waitFor(() => expect(repository.confirmMemberDonation).toHaveBeenCalledWith("t1", "u2"))
    })

    it("aprova quando o checklist fecha", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ members: [member("u1", "Thiago Freitas", true), member("u2", "Enzo Medeiros", true)] }))
        setup()
        await userEvent.click(await screen.findByRole("button", { name: "Aprovar" }))
        await vi.waitFor(() => expect(repository.approveTeam).toHaveBeenCalledWith("t1"))
    })

    it("exige o motivo para pedir ajuste e mostra a prévia", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup()
        await userEvent.click(await screen.findByRole("button", { name: "Pedir ajuste" }))
        await userEvent.click(screen.getByRole("button", { name: "Enviar para a equipe" }))
        expect(screen.getByText("Escreva o motivo para a equipe saber o que ajustar.")).toBeTruthy()
        expect(repository.rejectTeam).not.toHaveBeenCalled()
        await userEvent.click(screen.getByRole("button", { name: "Doação não entregue" }))
        expect(screen.getByText(/“Há doações não entregues/)).toBeTruthy()
        await userEvent.click(screen.getByRole("button", { name: "Enviar para a equipe" }))
        await vi.waitFor(() => expect(repository.rejectTeam).toHaveBeenCalledWith("t1", "Há doações não entregues. Confirme com a organização e reenvie."))
    })

    it("cancelar o pedido de ajuste não altera a equipe", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup()
        await userEvent.click(await screen.findByRole("button", { name: "Pedir ajuste" }))
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }))
        expect(repository.rejectTeam).not.toHaveBeenCalled()
        expect(screen.queryByText("Pedir ajuste: Informática B")).toBeNull()
    })

    it("remove um integrante só depois de confirmar", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup()
        await userEvent.click(await screen.findByRole("button", { name: /Remover, Enzo Medeiros/ }))
        expect(repository.removeTeamMember).not.toHaveBeenCalled()
        await userEvent.click(screen.getByRole("button", { name: "Remover da equipe" }))
        await vi.waitFor(() => expect(repository.removeTeamMember).toHaveBeenCalledWith("t1", "u2"))
    })

    it("fora de análise informa o status atual e não oferece aprovar", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "APPROVED" }))
        setup()
        expect(await screen.findByText("Equipe aprovada")).toBeTruthy()
        expect(screen.queryByRole("button", { name: "Aprovar" })).toBeNull()
    })

    it("mostra quem confirmou a doação quando o backend informa", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ members: [member("u1", "Thiago Freitas", true, { donation_confirmed_by: "Carlos Henrique" })] }))
        setup()
        expect(await screen.findByText(/Confirmada por Carlos Henrique/)).toBeTruthy()
    })

    it("mostra o erro quando a equipe não carrega", async () => {
        repository.getTeam.mockRejectedValue(new Error("falhou"))
        setup()
        expect(await screen.findByText("Não foi possível carregar a equipe.")).toBeTruthy()
    })
})
