import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { SeasonDetailView } from "./season-detail-view"

const detail = {
  season_id: "s1",
  name: "Intercurso 2026",
  year: 2026,
  status: "DRAFT",
  active: false,
  modality_ids: ["m1"],
  rules_document: "https://x/r.pdf" as string | null,
  registration_start_date: null,
  registration_end_date: null,
  total_teams_created: 4,
  total_teams_submitted: 3,
  total_teams_approved: 2,
  available_actions: ["edit_registration_dates"],
}
vi.mock("../hooks/use-seasons", () => ({ useSeason: () => ({ isPending: false, isError: false, data: detail }) }))
vi.mock("@/features/modality", () => ({
  useModalities: () => ({ isPending: false, isError: false, data: [{ modality_id: "m1", name: "Futsal" }] }),
}))

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SeasonDetailView id="s1" />
    </QueryClientProvider>,
  )

describe("SeasonDetailView", () => {
  it("mostra status, modalidades e link do regulamento", () => {
    renderView()
    expect(screen.getByText("Rascunho")).toBeTruthy()
    expect(screen.getByText("Futsal")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Regulamento/ }).getAttribute("href")).toBe("https://x/r.pdf")
  })

  it("mostra as estatísticas e os painéis de inscrição e finalização", () => {
    renderView()
    expect(screen.getByText("Equipes criadas").previousSibling?.textContent).toBe("4")
    expect(screen.getByRole("form", { name: "Datas das inscrições" })).toBeTruthy()
    expect(screen.getByText("Apenas temporadas em andamento podem ser finalizadas.")).toBeTruthy()
  })

  it("omite o regulamento quando não há documento", () => {
    detail.rules_document = null
    renderView()
    expect(screen.queryByRole("link", { name: /Regulamento/ })).toBeNull()
  })
})
