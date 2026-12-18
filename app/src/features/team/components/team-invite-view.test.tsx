import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError, type AxiosResponse } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { clearSession, getSnapshot, setSession } from "@/core/auth/session-store"
import { TeamInviteView } from "./team-invite-view"

const getTeamInvite = vi.hoisted(() => vi.fn())
const joinTeam = vi.hoisted(() => vi.fn())
const replace = vi.hoisted(() => vi.fn())
vi.mock("../repositories/team-repository", () => ({ getTeamInvite, joinTeam }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }))

const user = { userId: "u1", name: "Ana", email: null, matricula: "20231011", role: "USER", atleta: false, gender: null }
const invite = {
    team_id: "t1",
    name: "Falcões",
    modality_name: "Futsal",
    season_name: "Intercurso 2026",
    photo: null,
    members_count: 3,
    max_members: 10,
    owner_name: "Carla Dono",
    captain_name: "Bia Capitã",
}
const blocked = (status: number, error: string) =>
    new AxiosError("falhou", "ERR_BAD_REQUEST", undefined, undefined, { status, data: { error } } as AxiosResponse)

function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
        <QueryClientProvider client={client}>
            <TeamInviteView token="abc" />
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    getTeamInvite.mockReset()
    joinTeam.mockReset()
    replace.mockReset()
    clearSession()
    setSession(user)
})

describe("TeamInviteView", () => {
    it("mostra a equipe, a modalidade, as vagas, o dono e o capitão", async () => {
        getTeamInvite.mockResolvedValue(invite)
        setup()
        expect(await screen.findByRole("heading", { name: "Falcões" })).toBeTruthy()
        expect(screen.getByText("Futsal · Intercurso 2026")).toBeTruthy()
        expect(screen.getByText("3/10")).toBeTruthy()
        expect(screen.getByText("Carla Dono")).toBeTruthy()
        expect(screen.getByText("Bia Capitã")).toBeTruthy()
        expect(getTeamInvite).toHaveBeenCalledWith("abc", expect.anything())
    })

    it("indica carregamento enquanto busca o convite", () => {
        getTeamInvite.mockReturnValue(new Promise(() => {}))
        setup()
        expect(screen.getByRole("status").textContent).toContain("Carregando o convite")
    })

    it("oferece nova tentativa quando o convite não carrega", async () => {
        getTeamInvite.mockRejectedValueOnce(new Error("rede")).mockResolvedValueOnce(invite)
        setup()
        await userEvent.click(await screen.findByRole("button", { name: /tentar de novo/i }))
        expect(await screen.findByRole("heading", { name: "Falcões" })).toBeTruthy()
    })

    it("explica o bloqueio de um convite que não existe", async () => {
        getTeamInvite.mockRejectedValue(blocked(404, "Convite não encontrado"))
        setup()
        expect(await screen.findByText("Convite não encontrado")).toBeTruthy()
        expect(screen.getByRole("link", { name: "Ver minhas equipes" }).getAttribute("href")).toBe("/equipes")
        expect(screen.queryByRole("button", { name: /entrar na equipe/i })).toBeNull()
    })

    it("ao entrar, confirma com os dados da equipe e marca o aluno como atleta", async () => {
        getTeamInvite.mockResolvedValue(invite)
        joinTeam.mockResolvedValue(undefined)
        setup()
        await userEvent.click(await screen.findByRole("button", { name: /entrar na equipe/i }))
        expect(await screen.findByText("Você entrou na equipe!")).toBeTruthy()
        expect(screen.getByText("4/10")).toBeTruthy()
        expect(getSnapshot().user?.atleta).toBe(true)
        expect(joinTeam).toHaveBeenCalledWith("abc")
    })

    it("troca o convite pelo bloqueio quando a equipe está cheia", async () => {
        getTeamInvite.mockResolvedValue(invite)
        joinTeam.mockRejectedValue(blocked(400, "Equipe cheia"))
        setup()
        await userEvent.click(await screen.findByRole("button", { name: /entrar na equipe/i }))
        expect(await screen.findByText("Equipe completa")).toBeTruthy()
        expect(getSnapshot().user?.atleta).toBe(false)
    })

    it("mantém o convite e avisa quando a falha pode ser repetida", async () => {
        getTeamInvite.mockResolvedValue(invite)
        joinTeam.mockRejectedValue(new Error("rede"))
        setup()
        await userEvent.click(await screen.findByRole("button", { name: /entrar na equipe/i }))
        expect(await screen.findByText("Não foi possível concluir agora. Tente novamente.")).toBeTruthy()
        expect(screen.getByRole("button", { name: /entrar na equipe/i })).toBeTruthy()
    })

    it("leva para as equipes quem já é membro", async () => {
        getTeamInvite.mockResolvedValue(invite)
        joinTeam.mockRejectedValue(blocked(409, "Você já é membro desta equipe"))
        setup()
        await userEvent.click(await screen.findByRole("button", { name: /entrar na equipe/i }))
        await waitFor(() => expect(replace).toHaveBeenCalledWith("/equipes"))
    })
})
