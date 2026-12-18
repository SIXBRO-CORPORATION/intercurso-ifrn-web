import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ActivityView } from "./activity-view"

const repository = vi.hoisted(() => ({ listActivity: vi.fn(), listFollows: vi.fn(), getPreferences: vi.fn() }))
vi.mock("../repositories/notification-repository", () => repository)

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ActivityView />
    </QueryClientProvider>,
  )

const item = (type: string, title: string, at = new Date().toISOString()) => ({ type, title, at, match_id: type.startsWith("MATCH") ? "m1" : null, team_id: null })

beforeEach(() => {
  repository.listFollows.mockReset().mockResolvedValue([])
  repository.getPreferences.mockReset().mockResolvedValue({ quiet_during_class: false, team_updates: true })
  repository.listActivity.mockReset().mockResolvedValue([])
})
afterEach(cleanup)

describe("ActivityView", () => {
  it("agrupa em agora, hoje e minha equipe", async () => {
    repository.listActivity.mockResolvedValue([item("MATCH_LIVE", "Química 14 x 11 Geologia"), item("MATCH_FINISHED", "Info 3 x 1 Edif"), item("TEAM_APPROVED", "Química foi aprovada")])
    renderView()
    const now = within(await screen.findByRole("region", { name: "Agora" }))
    expect(now.getByRole("link", { name: /Química 14 x 11/ })).toBeTruthy()
    expect(within(screen.getByRole("region", { name: "Hoje" })).getByText("Info 3 x 1 Edif")).toBeTruthy()
    expect(within(screen.getByRole("region", { name: "Minha equipe" })).getByText("Química foi aprovada")).toBeTruthy()
  })

  it("sugere seguir quando não há nada", async () => {
    renderView()
    expect(await screen.findByText("Nada por aqui ainda.")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Ver jogos" })).toBeTruthy()
  })
})
