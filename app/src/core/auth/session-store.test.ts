import { beforeEach, describe, expect, it, vi } from "vitest"
import { clearSession, getSnapshot, markSessionAsAthlete, setSession, subscribe } from "./session-store"

const user = { userId: "u1", name: "Ana", email: null, matricula: "20231011", role: "USER", atleta: false, gender: null }

beforeEach(() => {
  clearSession()
})

describe("markSessionAsAthlete", () => {
  it("atualiza o usuário da sessão e avisa quem escuta, uma única vez", () => {
    setSession(user)
    const listener = vi.fn()
    const unsubscribe = subscribe(listener)

    markSessionAsAthlete()
    markSessionAsAthlete()
    unsubscribe()

    expect(getSnapshot().user).toEqual({ ...user, atleta: true })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it("não cria sessão para visitante", () => {
    markSessionAsAthlete()
    expect(getSnapshot()).toEqual({ status: "anonymous", user: null })
  })
})
