import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { TeamSummary } from "../schemas/team-schema"
import { TeamRow } from "./team-row"

const team: TeamSummary = { team_id: "t 1", name: "Falcões", modality_id: "m1", status: "APPROVED", members_count: 3 }

describe("TeamRow", () => {
    it("leva ao detalhe da equipe pelo nome", () => {
        render(
            <ul>
                <TeamRow team={team} detail="Futsal, 3 integrantes" />
            </ul>,
        )
        expect(screen.getByRole("link", { name: "Falcões" }).getAttribute("href")).toBe("/equipes/t%201")
    })

    it("mantém os botões da linha fora do link", () => {
        render(
            <ul>
                <TeamRow team={team} detail="Futsal">
                    <button type="button">Postar a escalação</button>
                </TeamRow>
            </ul>,
        )
        expect(screen.getByRole("button", { name: "Postar a escalação" }).closest("a")).toBeNull()
    })
})
