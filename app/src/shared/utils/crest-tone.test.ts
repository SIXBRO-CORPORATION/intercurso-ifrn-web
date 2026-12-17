import { describe, expect, it } from "vitest"
import { crestTone } from "./crest-tone"

describe("crestTone", () => {
  it("reconhece o curso com acento e turma, e ignora nomes livres", () => {
    expect(crestTone("Informática A")).toBe("bg-crest-informatica")
    expect(crestTone("QUÍMICA")).toBe("bg-crest-quimica")
    expect(crestTone("Falcões")).toBeUndefined()
    expect(crestTone(undefined)).toBeUndefined()
  })
})
