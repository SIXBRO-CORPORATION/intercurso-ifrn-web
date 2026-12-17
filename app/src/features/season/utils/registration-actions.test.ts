import { describe, expect, it } from "vitest"
import { getRegistrationActionBlocks } from "./registration-actions"

describe("getRegistrationActionBlocks", () => {
  it("rascunho: só edita as datas", () => {
    const blocks = getRegistrationActionBlocks("DRAFT")
    expect(blocks.editDates).toBeNull()
    expect(blocks.closeRegistration).toBe("As inscrições ainda não foram abertas.")
    expect(blocks.reopenRegistration).toBe("As inscrições ainda não foram abertas.")
  })

  it("inscrições abertas: edita as datas e encerra, mas não reabre", () => {
    const blocks = getRegistrationActionBlocks("REGISTRATION_OPEN")
    expect(blocks.editDates).toBeNull()
    expect(blocks.closeRegistration).toBeNull()
    expect(blocks.reopenRegistration).toBe("As inscrições já estão abertas.")
  })

  it("inscrições encerradas: só reabre, com a nova data de encerramento", () => {
    const blocks = getRegistrationActionBlocks("REGISTRATION_CLOSED")
    expect(blocks.reopenRegistration).toBeNull()
    expect(blocks.editDates).toBe("Com as inscrições encerradas, reabra-as para definir uma nova data de encerramento.")
    expect(blocks.closeRegistration).toBe("As inscrições já foram encerradas.")
  })

  it("em andamento e finalizada: nenhuma ação, cada uma com motivo", () => {
    for (const status of ["IN_PROGRESS", "FINISHED"] as const) {
      const blocks = getRegistrationActionBlocks(status)
      expect(Object.values(blocks).every((reason) => typeof reason === "string" && reason.length > 0)).toBe(true)
    }
    expect(getRegistrationActionBlocks("IN_PROGRESS").editDates).toBe("Não é possível editar as datas de uma temporada em andamento.")
    expect(getRegistrationActionBlocks("FINISHED").editDates).toBe("Esta temporada já foi finalizada.")
  })
})
