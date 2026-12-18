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

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })
const renderButton = (live = false, client = newClient()) =>
  render(
    <QueryClientProvider client={client}>
      <FollowMatchButton matchId="m1" label="Química x Edificações" live={live} />
    </QueryClientProvider>,
  )
const resume = () => sessionStorage.setItem("intercurso:pending-action", JSON.stringify({ type: "follow-match", id: "m1", at: Date.now() }))

const follow = { target_type: "MATCH", target_id: "m1", notify_start: true, notify_score: true, notify_result: true }

beforeEach(() => {
  auth.status = "authenticated"
  sessionStorage.clear()
  repository.listFollows.mockReset().mockResolvedValue([])
  repository.saveFollow.mockReset().mockResolvedValue(follow)
  repository.removeFollow.mockReset()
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

  it("segue o jogo mesmo sem querer o push", async () => {
    push.pushState.mockReturnValue("default")
    resume()
    renderButton()
    await userEvent.click(await screen.findByRole("button", { name: "Agora não" }))
    expect(repository.saveFollow).toHaveBeenCalledTimes(1)
    expect(push.enablePush).not.toHaveBeenCalled()
  })

  it("não regrava as escolhas de um jogo já seguido ao retomar", async () => {
    repository.listFollows.mockResolvedValue([{ ...follow, notify_score: false }])
    resume()
    renderButton()
    expect(await screen.findByRole("heading", { name: "Você segue este jogo" })).toBeTruthy()
    expect(repository.saveFollow).not.toHaveBeenCalled()
  })

  it("não deixa clicar antes de saber o que já é seguido", () => {
    repository.listFollows.mockReturnValue(new Promise(() => {}))
    renderButton()
    expect(screen.getByRole("button", { name: "Me avise quando começar" }).hasAttribute("disabled")).toBe(true)
  })

  it("não diz que segue quando a gravação falha", async () => {
    repository.saveFollow.mockRejectedValue(new Error("500"))
    renderButton()
    await waitFor(() => expect(screen.getByRole("button", { name: "Me avise quando começar" }).hasAttribute("disabled")).toBe(false))
    await userEvent.click(screen.getByRole("button", { name: "Me avise quando começar" }))
    expect(await screen.findByText(/Não foi possível salvar/)).toBeTruthy()
    expect(screen.queryByRole("heading", { name: "Você segue este jogo" })).toBeNull()
  })

  it("não mostra o aviso de outra sessão ao visitante", () => {
    auth.status = "anonymous"
    const client = newClient()
    client.setQueryData(["messaging", "follows"], [follow])
    renderButton(false, client)
    expect(screen.getByRole("button", { name: "Me avise quando começar" })).toBeTruthy()
  })

  it("muda o rótulo num jogo ao vivo", () => {
    renderButton(true)
    expect(screen.getByRole("button", { name: "Me avise" })).toBeTruthy()
  })

  it("avisa quando deixar de seguir falha", async () => {
    repository.listFollows.mockResolvedValue([follow])
    repository.removeFollow.mockRejectedValue(new Error("500"))
    renderButton()
    await userEvent.click(await screen.findByRole("button", { name: "Aviso ativo" }))
    await userEvent.click(screen.getByRole("button", { name: "Deixar de seguir" }))
    expect(await screen.findByText(/Não foi possível/)).toBeTruthy()
  })

  it("explica antes de pedir a permissão e segue mesmo se ela for recusada", async () => {
    push.pushState.mockReturnValue("default")
    push.enablePush.mockResolvedValue("blocked")
    renderButton()
    await waitFor(() => expect(screen.getByRole("button", { name: "Me avise quando começar" }).hasAttribute("disabled")).toBe(false))
    await userEvent.click(screen.getByRole("button", { name: "Me avise quando começar" }))
    expect(push.enablePush).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole("button", { name: "Permitir avisos" }))
    expect(repository.saveFollow).toHaveBeenCalled()
    expect(await screen.findByText(/bloqueados neste navegador/)).toBeTruthy()
  })
})
