import { describe, expect, it } from "vitest"
import { createUserFormSchema, updateUserFormSchema } from "./user-schema"

const create = { name: "  Maria Souza  ", email: "", cpf: "12345678901", matricula: "20231011", role: "MONITOR" }
const update = { user_id: "8f14e45f-ceea-467a-9575-1c7a3f1d2b10", name: "", email: "", role: "", atleta: "", active: "" }
const issues = (result: { error?: { issues: { path: PropertyKey[] }[] } }) => result.error?.issues.map((i) => i.path.join("."))

describe("createUserFormSchema", () => {
  it("apara o nome e omite o e-mail vazio", () => {
    expect(createUserFormSchema.parse(create)).toEqual({ name: "Maria Souza", cpf: "12345678901", matricula: "20231011", role: "MONITOR" })
  })

  it("aplica os limites do backend", () => {
    const bad = { name: " ab ", email: "x@", cpf: "123.456.789-01", matricula: "123456789012345", role: "USER" }
    expect(issues(createUserFormSchema.safeParse(bad))).toEqual(["name", "email", "cpf", "matricula", "role"])
  })
})

describe("updateUserFormSchema", () => {
  it("envia só o que foi preenchido, com booleanos", () => {
    expect(updateUserFormSchema.parse({ ...update, atleta: "true", active: "false" })).toEqual({ user_id: update.user_id, atleta: true, active: false })
    expect(updateUserFormSchema.parse({ ...update, role: "USER", name: " Ana Lima " })).toEqual({ user_id: update.user_id, role: "USER", name: "Ana Lima" })
  })

  it("exige um id válido e ao menos uma alteração", () => {
    expect(issues(updateUserFormSchema.safeParse({ ...update, user_id: "123", active: "true" }))).toEqual(["user_id"])
    expect(issues(updateUserFormSchema.safeParse(update))).toEqual(["name"])
  })
})
