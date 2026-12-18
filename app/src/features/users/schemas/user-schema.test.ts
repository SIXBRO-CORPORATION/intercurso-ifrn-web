import { describe, expect, it } from "vitest"
import { createUserFormSchema, editUserFormSchema } from "./user-schema"

const create = { name: "  Maria Souza  ", email: "", cpf: "12345678901", matricula: "20231011", role: "MONITOR" }
const edit = { name: " Ana Lima ", email: "", role: "USER", atleta: "true", active: "false" }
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

describe("editUserFormSchema", () => {
  it("apara o nome, omite o e-mail vazio e converte os booleanos", () => {
    expect(editUserFormSchema.parse(edit)).toEqual({ name: "Ana Lima", role: "USER", atleta: true, active: false })
  })

  it("exige nome, papel e situação", () => {
    expect(issues(editUserFormSchema.safeParse({ ...edit, name: "", role: "", active: "" }))).toEqual(["name", "role", "active"])
  })
})
