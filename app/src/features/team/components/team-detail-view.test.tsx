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
vi.mock("@/features/notifications", () => ({ FollowMatchButton: ({ label }: { label: string }) => <button type="button">{label}</button> }))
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


async function openMemberMenu(name: string) {
    await userEvent.click(await screen.findByRole("button", { name: `Opções de ${name}` }))
}

async function openTeamMenu() {
    await userEvent.click(await screen.findByRole("button", { name: "Mais opções da equipe" }))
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
    it("lista os integrantes com papel e como entraram, sem expor doação nem matrícula", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        expect(await screen.findByRole("heading", { name: "Falcões" })).toBeTruthy()
        expect(screen.getByRole("heading", { name: "Integrantes (3)" })).toBeTruthy()
        expect(screen.getByText("Só nome e papel, nunca matrícula")).toBeTruthy()
        expect(screen.getByText("Você, responsável e capitão")).toBeTruthy()
        expect(screen.getAllByText("Entrou pelo link")).toHaveLength(2)
        expect(screen.queryByText(/Doação/)).toBeNull()
    })

    it("mostra o status Montando enquanto falta gente para o mínimo e Fechado quando atinge", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ modality_id: "m1" }))
        rules.modalities = [{ modality_id: "m1", min_members: 5, max_members: 10, gender_mode: "MALE" }]
        const { unmount } = setup(sessionUser("owner"))
        expect(await screen.findByText("Montando")).toBeTruthy()
        expect(screen.getByText("3 de 5 para inscrever")).toBeTruthy()
        expect(screen.getByRole("link", { name: /Chamar o time/ }).getAttribute("href")).toBe("/equipes/t1/convite")
        unmount()
        rules.modalities = [{ modality_id: "m1", min_members: 3, max_members: 10, gender_mode: "MALE" }]
        setup(sessionUser("owner"))
        expect(await screen.findByText("Fechado")).toBeTruthy()
        expect(screen.getByText("Time fechado. Já dá para inscrever.")).toBeTruthy()
        expect(screen.getByRole("button", { name: /Inscrever equipe/ })).toBeTruthy()
        expect(screen.getByRole("link", { name: /Chamar reservas/ })).toBeTruthy()
    })

    it("mostra o convite compacto com link e a porta para o QR, a mensagem e o story", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        expect(await screen.findByText(`${window.location.host}/convite/tok123`)).toBeTruthy()
        expect(screen.getByRole("link", { name: /QR, story e mensagem/ }).getAttribute("href")).toBe("/equipes/t1/convite")
        expect(screen.getByRole("button", { name: "Copiar link" })).toBeTruthy()
        expect(screen.queryByRole("button", { name: /Gerar novo convite/ })).toBeNull()
    })

    it("mostra a atividade de quem entrou", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        expect(await screen.findByRole("heading", { name: "Atividade" })).toBeTruthy()
        expect(screen.getByText("Você criou a equipe")).toBeTruthy()
        expect(screen.getByText("Ana Souza entrou pelo link")).toBeTruthy()
    })

    it("esconde convite e gestão do integrante comum, que só pode sair", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ invite_token: null }))
        setup(sessionUser("ana"))
        await screen.findByRole("heading", { name: "Falcões" })
        expect(screen.queryByRole("heading", { name: "Convite" })).toBeNull()
        expect(screen.queryByRole("button", { name: /Opções de/ })).toBeNull()
        await openTeamMenu()
        expect(screen.queryByRole("menuitem", { name: /Excluir equipe/ })).toBeNull()
        expect((screen.getByRole("menuitem", { name: "Sair da equipe" }) as HTMLButtonElement).disabled).toBe(false)
    })

    it("bloqueia a saída do dono e mostra o motivo", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await openTeamMenu()
        expect((screen.getByRole("menuitem", { name: /Sair da equipe/ }) as HTMLButtonElement).disabled).toBe(true)
        expect(screen.getByText(OWNER_LEAVE_REASON)).toBeTruthy()
    })

    it("depois do envio bloqueia as ações do dono com o motivo", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "SUBMITTED" }))
        setup(sessionUser("owner"))
        await screen.findByText("Em análise")
        expect(screen.queryByRole("button", { name: /Opções de/ })).toBeNull()
        await openTeamMenu()
        expect((screen.getByRole("menuitem", { name: /Excluir equipe/ }) as HTMLButtonElement).disabled).toBe(true)
        expect(screen.getAllByText(LOCKED_REASON).length).toBeGreaterThan(0)
    })

    it("o monitor ainda gerencia depois do envio", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "APPROVED" }))
        setup(sessionUser("mon", "MONITOR"))
        await openMemberMenu("Ana Souza")
        expect((screen.getByRole("menuitem", { name: /Remover do time/ }) as HTMLButtonElement).disabled).toBe(false)
    })

    it("não oferece remover o dono nem tornar capitão quem já é", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await screen.findByRole("heading", { name: "Falcões" })
        expect(screen.queryByRole("button", { name: "Opções de Carla Dona" })).toBeNull()
        await openMemberMenu("Ana Souza")
        expect(screen.getByRole("menuitem", { name: /Tornar capitão/ })).toBeTruthy()
    })

    it("pede confirmação antes de definir o capitão e só então chama a API", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await openMemberMenu("Ana Souza")
        await userEvent.click(screen.getByRole("menuitem", { name: /Tornar capitão/ }))
        expect(repository.setTeamCaptain).not.toHaveBeenCalled()
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Tornar capitão" }))
        await waitFor(() => expect(repository.setTeamCaptain).toHaveBeenCalledWith("t1", "ana"))
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    })

    it("cancelar a confirmação não remove ninguém", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await openMemberMenu("Bia Lima")
        await userEvent.click(screen.getByRole("menuitem", { name: /Remover do time/ }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" }))
        expect(repository.removeTeamMember).not.toHaveBeenCalled()
    })

    it("remove o integrante depois de confirmar", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await openMemberMenu("Bia Lima")
        await userEvent.click(screen.getByRole("menuitem", { name: /Remover do time/ }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remover da equipe" }))
        await waitFor(() => expect(repository.removeTeamMember).toHaveBeenCalledWith("t1", "bia"))
    })

    it("sai da equipe e volta para Minhas equipes", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ invite_token: null }))
        setup(sessionUser("ana"))
        await openTeamMenu()
        await userEvent.click(screen.getByRole("menuitem", { name: "Sair da equipe" }))
        const dialog = screen.getByRole("dialog")
        expect(within(dialog).getByText("Sair da Falcões?")).toBeTruthy()
        expect(within(dialog).getByText("Carla vai ser avisado e a sua vaga volta a ficar aberta.")).toBeTruthy()
        await userEvent.click(within(dialog).getByRole("button", { name: "Sair da Falcões" }))
        await waitFor(() => expect(repository.leaveTeam).toHaveBeenCalledWith("t1"))
        await waitFor(() => expect(replace).toHaveBeenCalledWith("/equipes"))
    })

    it("exclui a equipe depois de confirmar e volta para Minhas equipes", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        setup(sessionUser("owner"))
        await openTeamMenu()
        await userEvent.click(screen.getByRole("menuitem", { name: /Excluir equipe/ }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Excluir equipe" }))
        await waitFor(() => expect(repository.deleteTeam).toHaveBeenCalledWith("t1"))
        await waitFor(() => expect(replace).toHaveBeenCalledWith("/equipes"))
    })

    it("mantém o diálogo aberto e mostra o erro quando a ação falha", async () => {
        repository.getTeam.mockResolvedValue(makeTeam())
        repository.removeTeamMember.mockRejectedValue(new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status: 409, data: { error: "A equipe já foi enviada." } } as AxiosResponse))
        setup(sessionUser("owner"))
        await openMemberMenu("Bia Lima")
        await userEvent.click(screen.getByRole("menuitem", { name: /Remover do time/ }))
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
        rules.modalities = [{ modality_id: "m1", min_members: 3, max_members: 10, gender_mode: "MALE" }]
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: /Inscrever equipe/ }))
        const dialog = screen.getByRole("dialog")
        expect(within(dialog).getByRole("heading", { name: "Inscrever a Falcões?" })).toBeTruthy()
        expect(within(dialog).getByText("3 integrantes, Futsal")).toBeTruthy()
        expect(within(dialog).getByText("O time fica fechado")).toBeTruthy()
        expect(within(dialog).getByText("Cada uma faz a doação")).toBeTruthy()
        expect(within(dialog).getByText("A organização aprova")).toBeTruthy()
        expect(repository.submitTeam).not.toHaveBeenCalled()
        await userEvent.click(within(dialog).getByRole("button", { name: "Inscrever equipe" }))
        await waitFor(() => expect(repository.submitTeam).toHaveBeenCalledWith("t1"))
    })

    it("trava o envio no diálogo se as inscrições encerrarem durante a confirmação", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ modality_id: "m1" }))
        rules.modalities = [{ modality_id: "m1", min_members: 3, max_members: 10, gender_mode: "MALE" }]
        const view = setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: /Inscrever equipe/ }))
        rules.registrationOpen = false
        view.rerender(
            <QueryClientProvider client={new QueryClient()}>
                <TeamDetailView teamId="t1" />
            </QueryClientProvider>,
        )
        const dialog = await screen.findByRole("dialog")
        expect(await within(dialog).findByText("Inscrições encerradas")).toBeTruthy()
        expect((within(dialog).getByRole("button", { name: "Inscrever equipe" }) as HTMLButtonElement).disabled).toBe(true)
    })

    it("em análise mostra as doações do time e a etapa da inscrição", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "SUBMITTED", invite_token: null, submitted_at: "2026-12-15T09:40:00" }))
        setup(sessionUser("ana"))
        expect(await screen.findByText("1 de 3 doações confirmadas")).toBeTruthy()
        expect(screen.getByText("Faltam Carla e Bia")).toBeTruthy()
        expect(screen.getByRole("heading", { name: "Sua doação" })).toBeTruthy()
        expect(screen.getByText("Inscrita")).toBeTruthy()
        expect(screen.getAllByText("Confirmada").length).toBeGreaterThan(0)
    })

    it("com ajuste pedido mostra o motivo e deixa o dono reabrir o time", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "REJECTED", invite_token: null, rejection_reason: "Júlia está com frequência abaixo de 75%." }))
        setup(sessionUser("owner"))
        expect(await screen.findByText("Precisa de ajuste")).toBeTruthy()
        expect(screen.getByText("A organização pediu um ajuste")).toBeTruthy()
        expect(screen.getByText(/Júlia está com frequência abaixo de 75%/)).toBeTruthy()
        await userEvent.click(screen.getByRole("button", { name: "Reabrir o time" }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Reabrir o time" }))
        await waitFor(() => expect(repository.returnTeamToDraft).toHaveBeenCalledWith("t1"))
    })

    it("aprovada celebra, mostra a estreia e some o botão de reabrir", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "APPROVED", invite_token: null, next_match: { match_id: "m9", opponent_name: "Tigres", scheduled_date: "2026-12-14T09:00:00" } }))
        setup(sessionUser("ana"))
        expect(await screen.findByText("A Falcões está no Intercurso.")).toBeTruthy()
        expect(screen.getByText("vs Tigres")).toBeTruthy()
        expect(screen.getByRole("link", { name: "Ver partida" }).getAttribute("href")).toBe("/partidas/m9")
        expect(screen.getByRole("button", { name: "Postar a escalação" })).toBeTruthy()
        expect(screen.queryByRole("button", { name: "Reabrir o time" })).toBeNull()
    })

    it("devolve a equipe em análise ao rascunho depois de confirmar", async () => {
        repository.getTeam.mockResolvedValue(makeTeam({ status: "SUBMITTED", invite_token: null }))
        setup(sessionUser("owner"))
        await userEvent.click(await screen.findByRole("button", { name: "Reabrir o time" }))
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Reabrir o time" }))
        await waitFor(() => expect(repository.returnTeamToDraft).toHaveBeenCalledWith("t1"))
    })
})
