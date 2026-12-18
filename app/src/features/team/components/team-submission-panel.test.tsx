import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import type { TeamDetail } from "../schemas/team-detail-schema"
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
const owner = { userId: "owner", role: "USER" }

function setup(team: TeamDetail, overrides: Partial<Parameters<typeof TeamSubmissionPanel>[0]> = {}) {
    const onReturnToDraft = vi.fn()
    render(<TeamSubmissionPanel team={team} viewer={owner} onReturnToDraft={onReturnToDraft} {...overrides} />)
    return { onReturnToDraft }
}

describe("TeamSubmissionPanel", () => {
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
