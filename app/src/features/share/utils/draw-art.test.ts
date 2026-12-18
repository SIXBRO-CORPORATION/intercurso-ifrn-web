import { describe, expect, it, vi } from "vitest"
import { ART_FORMATS, drawArt, type Art } from "./draw-art"

function fakeContext() {
  const texts: string[] = []
  const ctx = {
    fillRect: vi.fn(), save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(),
    measureText: (text: string) => ({ width: text.length * 30 }),
    fillText: (text: string) => void texts.push(text),
  }
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts, rect: ctx.fillRect }
}

const art: Art = {
  tone: "green", tag: "QUARTAS", title: "GOL.", subtitle: "Larissa Medeiros", band: "GOL",
  score: { teams: ["Química", "Geologia"], values: ["14", "11"] }, rows: ["01 Ana"], footer: "intercurso",
}
const colors = { black: "b", green: "g", yellow: "y", cream: "c", white: "w" }

describe("drawArt", () => {
  it("tem os três formatos pedidos", () => {
    expect(ART_FORMATS.story).toMatchObject({ width: 1080, height: 1920 })
    expect(ART_FORMATS.post).toMatchObject({ width: 1080, height: 1350 })
    expect(ART_FORMATS.score).toBeTruthy()
  })

  it("escreve título, nome, placar e lista", () => {
    const { ctx, texts } = fakeContext()
    drawArt(ctx, art, "story", colors, "sans")
    expect(texts).toEqual(expect.arrayContaining(["GOL.", "Larissa Medeiros", "14 x 11", "01 Ana", "intercurso.app"]))
  })

  it("na versão só placar deixa de fora o resto", () => {
    const { ctx, texts } = fakeContext()
    drawArt(ctx, art, "score", colors, "sans")
    expect(texts).toContain("14 x 11")
    expect(texts).not.toContain("GOL.")
    expect(texts).not.toContain("01 Ana")
  })
})
