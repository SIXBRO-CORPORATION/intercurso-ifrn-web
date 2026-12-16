import { describe, expect, it } from "vitest"
import type { SessionUser } from "@/core/auth/session-store"
import { toProfileFields } from "./profile-fields"

const user: SessionUser = { userId: "u1", name: "Ana", email: "ana@escolar.ifrn.edu.br", matricula: "20231011", role: "USER", atleta: true, gender: "FEMALE" }

describe("toProfileFields", () => {
  it("expõe matrícula, e-mail e condição de atleta", () => {
    expect(toProfileFields(user)).toEqual([
      { label: "Matrícula", value: "20231011" },
      { label: "E-mail", value: "ana@escolar.ifrn.edu.br" },
      { label: "Atleta", value: "Sim" },
    ])
  })

  it("trata e-mail ausente e quem não é atleta", () => {
    const values = toProfileFields({ ...user, email: null, atleta: false }).map((field) => field.value)
    expect(values).toEqual(["20231011", "Não informado", "Não"])
  })
})
