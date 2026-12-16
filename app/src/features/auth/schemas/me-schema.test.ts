import { describe, expect, it } from "vitest"
import { meResponseSchema } from "./me-schema"

// Formato do UserResponse do backend (GET /api/auth/me).
const me = {
  user_id: "0b6f6c2e-8f1a-4c55-9b0e-2a1d7e3f9a10",
  name: "Ana",
  email: null,
  matricula: "20231011",
  role: "USER",
  atleta: false,
  active: true,
  gender: "F",
  curso: null,
  campus: "NC",
}

describe("meResponseSchema", () => {
  it("aceita a resposta real e descarta o que o front não usa", () => {
    expect(meResponseSchema.parse({ success_bool: true, data: me }).data).toEqual({
      user_id: me.user_id,
      name: "Ana",
      email: null,
      matricula: "20231011",
      role: "USER",
      atleta: false,
      gender: "F",
    })
  })

  it.each([
    ["matrícula ausente", { ...me, matricula: undefined }],
    ["atleta que não é booleano", { ...me, atleta: "false" }],
    ["gênero desconhecido", { ...me, gender: "X" }],
    ["data nulo", null],
  ])("rejeita %s", (_, data) => {
    expect(meResponseSchema.safeParse({ data }).success).toBe(false)
  })
})
