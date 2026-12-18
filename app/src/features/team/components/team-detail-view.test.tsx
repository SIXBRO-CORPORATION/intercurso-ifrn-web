import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError, type AxiosResponse } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SessionUser } from "@/core/auth/session-store"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { LOCKED_REASON, OWNER_LEAVE_REASON } from "../utils/team-permissions"
import { TeamDetailView } from "./team-detail-view"

const repository = vi.hoisted(() => ({
    getTeam: vi.fn(),
    setTeamCaptain: vi.fn(),
    removeTeamMember: vi.fn(),
    leaveTeam: vi.fn(),
    deleteTeam: vi.fn(),
    regenerateTeamInvite: vi.fn(),
    submitTeam: vi.fn(),
    returnTeamToDraft: vi.fn(),
}))
const rules = vi.hoisted(() => ({ modalities: [] as object[], registrationOpen: true }))
const replace = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => ({ user: null as SessionUser | null }))
vi.mock("../repositories/team-repository", () => repository)
vi.mock("@/features/modality", () => ({ useModalities: () => ({ data: rules.modalities }) }))
vi.mock("@/features/season", () => ({
    useActiveSeason: () => ({ data: { season_id: "s1" }, isSuccess: true }),
    useRegistrationOpen: () => rules.registrationOpen,
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => ({ user: auth.user }) }))

const sessionUser = (userId: string, role = "USER"): SessionUser => ({ userId, name: userId, email: null, matricula: "1", role, atleta: true, gender: null })
const member = (user_id: string, name: string, extra: object = {}) => ({ user_id, name, photo: null, has_donated: false, joined_at: "2026-11-12T15:00:00", ...extra })
const makeTeam = (overrides: Partial<TeamDetail> = {}): TeamDetail => ({
    team_id: "t1",
    name: "Falcões",
    modality_name: "Futsal",
    season_name: "Intercurso 2026",
    status: "DRAFT",
    owner_id: "owner",
    captain_id: "owner",
    max_members: 10,
    invite_token: "tok123",
    next_match: null,
    members: [member("ana", "Ana Souza", { has_donated: true }), member("owner", "Carla Dona"), member("bia", "Bia Lima")],
    ...overrides,
})
const failure = (status: number) => new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status, data: {} } as AxiosResponse)

function setup(viewer: SessionUser) {
    auth.user = viewer
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
        <QueryClientProvider client={client}>
            <TeamDetailView teamId="t1" />
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    Object.values(repository).forEach((mock) => mock.mockReset())
    replace.mockReset()
    rules.modalities = []
    rules.registrationOpen = true
    repository.submitTeam.mockResolvedValue(undefined)
    repository.returnTeamToDraft.mockResolvedValue(undefined)
    repository.setTeamCaptain.mockResolvedValue(undefined)
    repository.removeTeamMember.mockResolvedValue(undefined)
    repository.leaveTeam.mockResolvedValue(undefined)
    repository.deleteTeam.mockResolvedValue(undefined)
    repository.regenerateTeamInvite.mockResolvedValue(undefined)
})

describe("TeamDetailView", () => {
    it("lista os jogadores com papel, doação e data de entrada, o dono primeiro", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        expect(await screen.findByRole("heading", { name: "Falcões" })).toBeTruthy()
        const rows = screen.getAllByRole("listitem")
        expect(rows).toHaveLength(3)
        expect(within(rows[0]).getByText("Carla Dona")).toBeTruthy()
        expect(within(rows[0]).getByText("Dono")).toBeTruthy()
        expect(within(rows[0]).getByText("Capitão")).toBeTruthy()
        expect(within(rows[0]).getByText("Doação pendente")).toBeTruthy()
        expect(within(rows[0]).getByText("Entrou em 12/11/2026")).toBeTruthy()
        expect(within(rows[1]).getByText("Doação feita")).toBeTruthy()
        expect(within(rows[1]).getByText("Membro")).toBeTruthy()
    })

    it("mostra o próximo jogo quando existe e some quando não existe", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ next_match: { match_id: "m9", opponent_name: "Tigres", scheduled_date: "2026-12-12T15:30:00" } }))
        const { unmount } = setup(sessionUser("owner"))
        expect(await screen.findByText("Contra Tigres")).toBeTruthy()
        expect(screen.getByRole("link", { name: "Ver partida" }).getAttribute("href")).toBe("/partidas/m9")
        unmount()
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await screen.findByRole("heading", { name: "Falcões" })
        expect(screen.queryByText("Próximo jogo")).toBeNull()
    })

    it("mostra o convite com link e QR Code ao dono", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        expect(await screen.findByText(`${window.location.origin}/convite/tok123`)).toBeTruthy()
        expect(screen.getByTitle("QR Code do convite da Falcões")).toBeTruthy()
        expect(screen.getByRole("button", { name: /Copiar link/ })).toBeTruthy()
    })

    it("esconde convite e gestão do integrante comum, que só pode sair", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ invite_token: null }))
        setup(sessionUser("ana"))
        await screen.findByRole("heading", { name: "Falcões" })
        expect(screen.queryByText("Convite")).toBeNull()
        expect(screen.queryByRole("button", { name: /Tornar capitão/ })).toBeNull()
        expect(screen.queryByRole("button", { name: /Remover/ })).toBeNull()
        expect(screen.queryByRole("button", { name: "Excluir equipe" })).toBeNull()
        expect((screen.getByRole("button", { name: "Sair da equipe" }) as HTMLButtonElement).disabled).toBe(false)
    })

    it("bloqueia a saída do dono e mostra o motivo", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        const leave = (await screen.findByRole("button", { name: "Sair da equipe" })) as HTMLButtonElement
        expect(leave.disabled).toBe(true)
        expect(screen.getByText(OWNER_LEAVE_REASON)).toBeTruthy()
        expect(leave.getAttribute("aria-describedby")).toBeTruthy()
    })

    it("depois do envio bloqueia as ações do dono com o motivo", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "SUBMITTED" }))
        setup(sessionUser("owner"))
        await screen.findByRole("heading", { name: "Falcões" })
        expect((screen.getByRole("button", { name: "Remover Ana Souza" }) as HTMLButtonElement).disabled).toBe(true)
        expect((screen.getByRole("button", { name: "Excluir equipe" }) as HTMLButtonElement).disabled).toBe(true)
        expect(screen.getAllByText(LOCKED_REASON).length).toBeGreaterThan(0)
    })

    it("o monitor ainda gerencia depois do envio", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "APPROVED" }))
        setup(sessionUser("mon", "MONITOR"))
        await screen.findByRole("heading", { name: "Falcões" })
        expect((screen.getByRole("button", { name: "Remover Ana Souza" }) as HTMLButtonElement).disabled).toBe(false)
        expect((screen.getByRole("button", { name: "Excluir equipe" }) as HTMLButtonElement).disabled).toBe(false)
    })

    it("não oferece remover o dono nem tornar capitão quem já é", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await screen.findByRole("heading", { name: "Falcões" })
        expect(screen.queryByRole("button", { name: "Remover Carla Dona" })).toBeNull()
        expect(screen.queryByRole("button", { name: "Tornar capitão Carla Dona" })).toBeNull()
        expect(screen.getByRole("button", { name: "Tornar capitão Ana Souza" })).toBeTruthy()
    })

    it("pede confirmação antes de definir o capitão e só então chama a API", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: "Tornar capitão Ana Souza" }))
        expect(repository.setTeamCaptain).not.toHaveBeenCalled()
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Tornar capitão" }))
        await waitFor(() => expect(repository.setTeamCaptain).toHaveBeenCalledWith("t1", "ana"))
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    })

    it("cancelar a confirmação não remove ninguém", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: "Remover Bia Lima" }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" }))
        expect(repository.removeTeamMember).not.toHaveBeenCalled()
    })

    it("remove o integrante depois de confirmar", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: "Remover Bia Lima" }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remover da equipe" }))
        await waitFor(() => expect(repository.removeTeamMember).toHaveBeenCalledWith("t1", "bia"))
    })

    it("sai da equipe e volta para Minhas equipes", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ invite_token: null }))
        setup(sessionUser("ana"))
        await userEvent.click(await screen.findByRole("button", { name: "Sair da equipe" }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sair da equipe" }))
        await waitFor(() => expect(repository.leaveTeam).toHaveBeenCalledWith("t1"))
        await waitFor(() => expect(replace).toHaveBeenCalledWith("/equipes"))
    })

    it("exclui a equipe depois de confirmar e volta para Minhas equipes", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: "Excluir equipe" }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Excluir equipe" }))
        await waitFor(() => expect(repository.deleteTeam).toHaveBeenCalledWith("t1"))
        await waitFor(() => expect(replace).toHaveBeenCalledWith("/equipes"))
    })

    it("gera novo convite depois de confirmar", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: /Gerar novo convite/ }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Gerar novo convite" }))
        await waitFor(() => expect(repository.regenerateTeamInvite).toHaveBeenCalledWith("t1"))
    })

    it("mantém o diálogo aberto e mostra o erro quando a ação falha", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        repository.removeTeamMember.mockRejectedValue(new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status: 409, data: { error: "A equipe já foi enviada." } } as AxiosResponse))
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: "Remover Bia Lima" }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remover da equipe" }))
        expect(await screen.findByText("A equipe já foi enviada.")).toBeTruthy()
        expect(screen.getByRole("dialog")).toBeTruthy()
        expect(replace).not.toHaveBeenCalled()
    })

    it("indica carregamento enquanto busca a equipe", () => {
        repository.getTeam.mockReturnValue(new Promise(() => {}))
        setup(sessionUser("owner"))
        expect(screen.getByText("Carregando a equipe…")).toBeTruthy()
    })

    it("mostra sem acesso quando o backend recusa ou não encontra a equipe", async () => {
        repository.getTeam.mockRejectedValue(failure(403))
        setup(sessionUser("zed"))
        expect(await screen.findByText("Você não tem acesso a essa equipe")).toBeTruthy()
        expect(screen.getByRole("link", { name: "Ver minhas equipes" }).getAttribute("href")).toBe("/equipes")
    })

    it("mostra erro com nova tentativa quando a busca falha", async () => {
        repository.getTeam.mockRejectedValueOnce(failure(500)).mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        expect(await screen.findByText("Não foi possível carregar a equipe.")).toBeTruthy()
        await userEvent.click(screen.getByRole("button", { name: /Tentar de novo/i }))
        expect(await screen.findByRole("heading", { name: "Falcões" })).toBeTruthy()
    })

    it("confirma com o resumo dos integrantes e envia a equipe para análise", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ modality_id: "m1" }))
        rules.modalities = [{ modality_id: "m1", min_members: 3, gender_mode: "MALE" }]
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: /Enviar equipe/ }))
        const dialog = screen.getByRole("dialog")
        expect(within(dialog).getByText("Bia Lima")).toBeTruthy()
        expect(repository.submitTeam).not.toHaveBeenCalled()
        await userEvent.click(within(dialog).getByRole("button", { name: "Enviar para análise" }))
        await waitFor(() => expect(repository.submitTeam).toHaveBeenCalledWith("t1"))
    })

    it("trava o envio no diálogo se as inscrições encerrarem durante a confirmação", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        const view = setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: /Enviar equipe/ }))
        rules.registrationOpen = false
        view.rerender(
            <QueryClientProvider client={new QueryClient()}>
                <TeamDetailView teamId="t1" />
            </QueryClientProvider>,
        )
        const dialog = await screen.findByRole("dialog")
        expect(await within(dialog).findByText("Inscrições encerradas")).toBeTruthy()
        expect((within(dialog).getByRole("button", { name: "Enviar para análise" }) as HTMLButtonElement).disabled).toBe(true)
    })

    it("devolve a equipe em análise ao rascunho depois de confirmar", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "SUBMITTED", invite_token: null }))
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: "Voltar para rascunho" }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Voltar para rascunho" }))
        await waitFor(() => expect(repository.returnTeamToDraft).toHaveBeenCalledWith("t1"))
    })
})
