import { ART_FORMATS, drawArt, type Art, type ArtColors, type ArtFormat } from "./draw-art"

/** As cores saem dos tokens do tema; o canvas não entende classes. */
export function themeColors(): ArtColors {
  const style = getComputedStyle(document.documentElement)
  const token = (name: string) => style.getPropertyValue(name).trim()
  return { black: token("--background"), green: token("--live"), yellow: token("--warning"), cream: token("--cream"), white: token("--foreground") }
}

/** Desenha a arte fora da tela e devolve o PNG, para baixar ou compartilhar sem abrir a prévia. */
export async function renderArt(art: Art, format: ArtFormat): Promise<Blob> {
  const canvas = document.createElement("canvas")
  canvas.width = ART_FORMATS[format].width
  canvas.height = ART_FORMATS[format].height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("canvas")
  await document.fonts?.ready
  drawArt(ctx, art, format, themeColors(), getComputedStyle(document.body).fontFamily)
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), "image/png"))
}
