import { describe, expect, it } from "vitest"
import { REASON_MAX_LENGTH, validateEditDates, validateReopenEnd } from "./registration-dates"

const now = new Date("2026-03-01T12:00:00")
const draft = { status: "DRAFT", registration_start_date: "2026-03-10T08:00:00" } as const
const open = { status: "REGISTRATION_OPEN", registration_start_date: "2026-02-20T08:00:00" } as const

describe("validateEditDates", () => {
  it("aceita alterar só o encerramento, só a abertura ou ambas", () => {
    expect(validateEditDates(draft, { registration_end_date: "2026-03-30T23:59" }, now)).toEqual({})
    expect(validateEditDates(draft, { registration_start_date: "2026-03-05T08:00" }, now)).toEqual({})
    expect(validateEditDates(draft, { registration_start_date: "2026-03-05T08:00", registration_end_date: "2026-03-30T23:59" }, now)).toEqual({})
  })

  it("exige ao menos uma data", () => {
    expect(validateEditDates(draft, {}, now)).toEqual({ registration_end_date: "Informe ao menos uma data para atualizar." })
    expect(validateEditDates(draft, { registration_start_date: "", registration_end_date: "" }, now)).toHaveProperty("registration_end_date")
  })

  it("rejeita abertura no passado e data inválida", () => {
    expect(validateEditDates(draft, { registration_start_date: "2026-02-28T08:00" }, now)).toEqual({
      registration_start_date: "A abertura deve ser agora ou no futuro.",
    })
    expect(validateEditDates(draft, { registration_start_date: "ontem" }, now)).toEqual({ registration_start_date: "Informe uma data válida." })
    expect(validateEditDates(draft, { registration_end_date: "amanhã" }, now)).toEqual({ registration_end_date: "Informe uma data válida." })
  })

  it("não deixa mudar a abertura depois que as inscrições abriram", () => {
    expect(validateEditDates(open, { registration_start_date: "2026-03-05T08:00" }, now)).toEqual({
      registration_start_date: "Não é possível alterar a abertura após o início das inscrições.",
    })
    expect(validateEditDates(open, { registration_end_date: "2026-03-30T23:59" }, now)).toEqual({})
  })

  it("exige encerramento depois da abertura efetiva: a nova ou a atual", () => {
    const message = "O encerramento deve ser depois da abertura."
    expect(validateEditDates(draft, { registration_end_date: "2026-03-10T08:00" }, now)).toEqual({ registration_end_date: message })
    expect(validateEditDates(draft, { registration_start_date: "2026-03-20T08:00", registration_end_date: "2026-03-15T08:00" }, now)).toEqual({
      registration_end_date: message,
    })
  })

  it("sem abertura registrada, não há como comparar o encerramento", () => {
    expect(validateEditDates({ status: "DRAFT", registration_start_date: null }, { registration_end_date: "2026-03-30T23:59" }, now)).toEqual({
      registration_end_date: "O encerramento deve ser depois da abertura.",
    })
  })

  it("limita o motivo a 500 caracteres, contando o texto aparado", () => {
    const end = { registration_end_date: "2026-03-30T23:59" }
    expect(REASON_MAX_LENGTH).toBe(500)
    expect(validateEditDates(draft, { ...end, reason: ` ${"a".repeat(500)} ` }, now)).toEqual({})
    expect(validateEditDates(draft, { ...end, reason: "a".repeat(501) }, now)).toEqual({ reason: "Use no máximo 500 caracteres." })
  })
})

describe("validateReopenEnd", () => {
  it("aceita encerramento futuro e depois da abertura", () => {
    expect(validateReopenEnd(open, "2026-04-01T23:59", now)).toBeNull()
  })

  it("exige a data e rejeita valor inválido", () => {
    expect(validateReopenEnd(open, "", now)).toBe("Informe a nova data de encerramento.")
    expect(validateReopenEnd(open, "xx", now)).toBe("Informe a nova data de encerramento.")
  })

  it("rejeita encerramento que não é depois de agora", () => {
    expect(validateReopenEnd(open, "2026-03-01T12:00", now)).toBe("O encerramento deve ser depois de agora.")
    expect(validateReopenEnd(open, "2026-02-28T12:00", now)).toBe("O encerramento deve ser depois de agora.")
  })

  it("rejeita encerramento que não é depois da abertura", () => {
    expect(validateReopenEnd({ registration_start_date: "2026-04-10T08:00:00" }, "2026-04-01T23:59", now)).toBe(
      "O encerramento deve ser depois da abertura.",
    )
  })
})
