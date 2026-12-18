import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { FollowMatchButton } from "./follow-match-button"

const auth = vi.hoisted(() => ({ status: "anonymous" as "anonymous" | "authenticated" }))
vi.mock("@/features/auth/contexts/auth-context", () => ({ useAuth: () => ({ status: auth.status }) }))
const repository = vi.hoisted(() => ({ listFollows: vi.fn(), saveFollow: vi.fn(), removeFollow: vi.fn() }))
vi.mock("../repositories/notification-repository", () => repository)
const push = vi.hoisted(() => ({ pushState: vi.fn(), enablePush: vi.fn() }))
vi.mock("../utils/web-push", () => push)

const renderButton = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FollowMatchButton matchId="m1" label="Química x Edificações" />
    </QueryClientProvider>,
  )

const follow = { target_type: "MATCH", target_id: "m1", notify_start: true, notify_score: true, notify_result: true }

beforeEach(() => {
  auth.status = "authenticated"
  sessionStorage.clear()
  repository.listFollows.mockReset().mockResolvedValue([])
  repository.saveFollow.mockReset().mockResolvedValue(follow)
  push.pushState.mockReset().mockReturnValue("granted")
  push.enablePush.mockReset().mockResolvedValue("granted")
})
afterEach(cleanup)

describe("FollowMatchButton", () => {
  it("pede o login ao visitante sem tirar da tela", async () => {
    auth.status = "anonymous"
    renderButton()
    await userEvent.click(screen.getByRole("button", { name: "Me avise quando começar" }))
    expect(screen.getByRole("heading", { name: "Entre para ser avisado" })).toBeTruthy()
    expect(screen.getByRole("link", { name: /Entrar com SUAP/ })).toBeTruthy()
    expect(repository.saveFollow).not.toHaveBeenCalled()
  })

  it("conclui a ação pendente uma única vez depois do login", async () => {
    sessionStorage.setItem("intercurso:pending-action", JSON.stringify({ type: "follow-match", id: "m1", at: Date.now() }))
    renderButton()
    await waitFor(() => expect(repository.saveFollow).toHaveBeenCalledTimes(1))
    expect(sessionStorage.getItem("intercurso:pending-action")).toBeNull()
  })

  it("explica antes de pedir a permissão e segue mesmo se ela for recusada", async () => {
    push.pushState.mockReturnValue("default")
    push.enablePush.mockResolvedValue("blocked")
    renderButton()
    await userEvent.click(await screen.findByRole("button", { name: "Me avise quando começar" }))
    expect(push.enablePush).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole("button", { name: "Permitir avisos" }))
    expect(repository.saveFollow).toHaveBeenCalled()
    expect(await screen.findByText(/bloqueados neste navegador/)).toBeTruthy()
  })
})
