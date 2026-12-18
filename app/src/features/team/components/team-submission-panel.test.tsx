import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import type { TeamDetail } from "../schemas/team-detail-schema"
import type { SubmitRule } from "../utils/team-submission"
import { TeamSubmissionPanel } from "./team-submission-panel"

const member = (user_id: string, gender: string, has_donated = false) => ({ user_id, name: user_id, photo: null, has_donated, joined_at: null, gender })
const makeTeam = (overrides: Partial<TeamDetail> = {}): TeamDetail => ({
    team_id: "t1",
    name: "Falcões",
    status: "DRAFT",
    owner_id: "owner",
    members: [member("owner", "MALE"), member("ana", "FEMALE", true)],
    ...overrides,
})
const rule: SubmitRule = { min_members: 4, gender_mode: "MIXED", min_male_members: 2, min_female_members: 2 }
const owner = { userId: "owner", role: "USER" }

function setup(team: TeamDetail, overrides: Partial<Parameters<typeof TeamSubmissionPanel>[0]> = {}) {
    const onSubmit = vi.fn()
    const onReturnToDraft = vi.fn()
    render(<TeamSubmissionPanel team={team} viewer={owner} rule={rule} registrationOpen onSubmit={onSubmit} onReturnToDraft={onReturnToDraft} {...overrides} />)
    return { onSubmit, onReturnToDraft }
}

describe("TeamSubmissionPanel", () => {
    it("desabilita o envio e explica quantos integrantes de cada gênero faltam", () => {
        setup(makeTeam())
        const button = screen.getByRole("button", { name: /enviar equipe/i })
        expect(button).toHaveProperty("disabled", true)
        expect(button.getAttribute("aria-describedby") && document.getElementById(button.getAttribute("aria-describedby")!)?.textContent).toBe("Faltam 2 integrantes para o mínimo da modalidade (faltam 1 homem e 1 mulher).")
    })

    it("pede o envio quando a equipe cumpre a modalidade", async () => {
        const { onSubmit } = setup(makeTeam({ members: [member("owner", "MALE"), member("b", "MALE"), member("a", "FEMALE"), member("c", "FEMALE")] }))
        await userEvent.click(screen.getByRole("button", { name: /enviar equipe/i }))
        expect(onSubmit).toHaveBeenCalledOnce()
    })

    it("bloqueia o envio com as inscrições encerradas", () => {
        setup(makeTeam(), { rule: null, registrationOpen: false })
        expect(screen.getByRole("button", { name: /enviar equipe/i })).toHaveProperty("disabled", true)
        expect(screen.getByText(/inscrições foram encerradas/i)).toBeTruthy()
    })

    it("não mostra o envio a quem não é dono", () => {
        setup(makeTeam(), { viewer: { userId: "ana", role: "USER" } })
        expect(screen.queryByRole("button", { name: /enviar equipe/i })).toBeNull()
    })

    it("em análise, mostra os próximos passos, o progresso das doações e permite voltar ao rascunho", async () => {
        const { onReturnToDraft } = setup(makeTeam({ status: "SUBMITTED" }))
        expect(screen.getByRole("heading", { name: /em análise/i })).toBeTruthy()
        expect(screen.getByText("1 de 2 doações confirmadas")).toBeTruthy()
        expect(screen.getByRole("progressbar", { name: /doações/i })).toHaveProperty("ariaValueNow", "1")
        await userEvent.click(screen.getByRole("button", { name: /voltar para rascunho/i }))
        expect(onReturnToDraft).toHaveBeenCalledOnce()
    })

    it("esconde o retorno ao rascunho quando o backend não permite", () => {
        setup(makeTeam({ status: "SUBMITTED", can_return_to_draft: false }))
        expect(screen.queryByRole("button", { name: /voltar para rascunho/i })).toBeNull()
    })

    it("rejeitada, mostra o motivo", () => {
        setup(makeTeam({ status: "REJECTED", rejection_reason: "Documentação incompleta." }))
        expect(screen.getByText("Documentação incompleta.")).toBeTruthy()
    })
})
