import { describe, expect, it } from "vitest"
import { userChanges } from "./user-changes"

const user = { user_id: "u1", name: "Maria Souza", email: null, matricula: "20231011", role: "MONITOR" as const, atleta: false, active: true }
const same = { name: "Maria Souza", role: "MONITOR" as const, atleta: false, active: true }

describe("userChanges", () => {
  it("não devolve nada quando tudo está igual", () => {
    expect(userChanges(user, same)).toEqual({})
  })

  it("não conta como mudança o espaço que veio do cadastro", () => {
    expect(userChanges({ ...user, name: " Maria Souza " }, same)).toEqual({})
  })

  it("devolve só o que mudou, inclusive para falso", () => {
    expect(userChanges(user, { ...same, active: false, email: "maria@ifrn.edu.br" })).toEqual({ active: false, email: "maria@ifrn.edu.br" })
  })
})
