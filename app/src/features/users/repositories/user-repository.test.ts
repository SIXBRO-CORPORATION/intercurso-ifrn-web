import { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it } from "vitest"
import { api } from "@/lib/axios"
import { createUser, listUsers, updateUser } from "./user-repository"

// Formato de UserResponse do backend.
const user = {
  user_id: "u1", name: "Maria Souza", email: null, matricula: "20231011", role: "MONITOR",
  atleta: false, active: true, gender: null, curso: null, campus: null,
}

let reply: unknown
let status: number
let calls: InternalAxiosRequestConfig[]

beforeEach(() => {
  calls = []
  status = 200
  reply = { success_bool: true, data: user, message: "ok" }
  api.defaults.adapter = async (config) => {
    calls.push(config)
    const response = { data: reply, status, statusText: "", headers: {}, config }
    if (status >= 400) throw new AxiosError("fail", "ERR_BAD_REQUEST", config, null, response)
    return response
  }
})

describe("user repository", () => {
  it("cria por POST /api/user/", async () => {
    const body = { name: "Maria Souza", cpf: "12345678901", matricula: "20231011", role: "MONITOR" as const }
    expect((await createUser(body)).user_id).toBe("u1")
    expect(calls[0].method).toBe("post")
    expect(calls[0].url).toBe("/api/user/")
    expect(JSON.parse(calls[0].data)).toEqual(body)
  })

  it("edita por PATCH com o id fora do corpo", async () => {
    await updateUser({ user_id: "u 1", active: false })
    expect(calls[0].method).toBe("patch")
    expect(calls[0].url).toBe("/api/user/u%201")
    expect(JSON.parse(calls[0].data)).toEqual({ active: false })
  })

  it("rejeita resposta inválida e repassa erro HTTP", async () => {
    reply = { data: { ...user, role: "OUTRO" } }
    await expect(updateUser({ user_id: "u1" })).rejects.toThrow()
    status = 400
    await expect(createUser({ name: "a", cpf: "1", matricula: "1", role: "ADMIN" })).rejects.toThrow()
  })
})

describe("listUsers", () => {
  const signal = new AbortController().signal
  const page = { items: [user], total: 21, page: 2, size: 20 }

  it("envia só os filtros preenchidos, com a busca aparada", async () => {
    reply = { data: page }
    const result = await listUsers({ q: "  maria ", role: "MONITOR", active: "false", atleta: "", page: 2 }, signal)
    expect(calls[0].url).toBe("/api/user/")
    expect(calls[0].params).toEqual({ q: "maria", role: "MONITOR", active: "false", page: 2, size: 20 })
    expect(calls[0].signal).toBe(signal)
    expect(result.total).toBe(21)
    expect(result.items[0].matricula).toBe("20231011")
  })

  it("rejeita resposta inválida e repassa erro HTTP", async () => {
    const filters = { q: "", role: "", active: "", atleta: "", page: 1 } as const
    reply = { data: { ...page, total: "21" } }
    await expect(listUsers(filters, signal)).rejects.toThrow()
    status = 403
    await expect(listUsers(filters, signal)).rejects.toThrow()
  })
})
