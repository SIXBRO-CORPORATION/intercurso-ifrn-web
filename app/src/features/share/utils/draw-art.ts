export const ART_FORMATS = {
  story: { label: "Story", width: 1080, height: 1920 },
  post: { label: "Post", width: 1080, height: 1350 },
  score: { label: "Só placar", width: 1080, height: 1350 },
} as const

export type ArtFormat = keyof typeof ART_FORMATS
export type ArtTone = "black" | "green" | "yellow" | "cream" | "white"
export type ArtColors = Record<ArtTone, string>

export type Art = {
  /** Uma cor por momento: nunca duas cores de destaque na mesma arte. */
  tone: ArtTone
  tag: string
  title: string
  subtitle?: string
  /** Palavra repetida na fita inclinada. */
  band?: string
  score?: { teams: [string, string]; values: [string, string] }
  rows?: string[]
  footer?: string
}

const MARGIN = 80
const INK: Record<ArtTone, ArtTone> = { black: "white", green: "black", yellow: "black", cream: "black", white: "black" }

/** Reduz a fonte até o texto caber na largura. */
function line(ctx: CanvasRenderingContext2D, text: string, y: number, size: number, font: string, width: number) {
  let current = size
  do {
    ctx.font = `800 ${current}px ${font}`
    current -= 4
  } while (ctx.measureText(text).width > width && current > 24)
  ctx.fillText(text, width / 2 + MARGIN, y)
}

export function drawArt(ctx: CanvasRenderingContext2D, art: Art, format: ArtFormat, colors: ArtColors, font: string) {
  const { width, height } = ART_FORMATS[format]
  const inner = width - MARGIN * 2
  const ink = colors[INK[art.tone]]
  ctx.fillStyle = colors[art.tone]
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = ink
  ctx.textBaseline = "alphabetic"

  ctx.textAlign = "left"
  ctx.font = `800 52px ${font}`
  ctx.fillText("INC", MARGIN, 120)
  ctx.textAlign = "right"
  ctx.font = `700 34px ${font}`
  ctx.fillText(art.tag, width - MARGIN, 116)
  ctx.textAlign = "center"

  if (format === "score" && art.score) {
    line(ctx, art.score.teams[0], height * 0.3, 80, font, inner)
    line(ctx, art.score.values.join(" x "), height * 0.55, 260, font, inner)
    line(ctx, art.score.teams[1], height * 0.72, 80, font, inner)
    line(ctx, "intercurso.app", height - 80, 34, font, inner)
    return
  }

  let y = height * (format === "story" ? 0.2 : 0.17)
  if (art.band) {
    ctx.save()
    ctx.translate(width / 2, y)
    ctx.rotate((-4 * Math.PI) / 180)
    ctx.fillRect(-width, -46, width * 2, 92)
    ctx.fillStyle = colors[art.tone]
    ctx.font = `800 40px ${font}`
    ctx.fillText(Array(8).fill(art.band).join("  "), 0, 14)
    ctx.restore()
    ctx.fillStyle = ink
    y += 190
  } else y += 60

  line(ctx, art.title, y, 150, font, inner)
  if (art.subtitle) line(ctx, art.subtitle, (y += 100), 64, font, inner)
  if (art.score) {
    line(ctx, art.score.values.join(" x "), (y += 230), 200, font, inner)
    line(ctx, art.score.teams.join(" x "), (y += 90), 52, font, inner)
  }
  y += 110
  // A lista se ajusta ao espaço que sobra acima do rodapé.
  const rows = art.rows ?? []
  const step = rows.length ? Math.min(72, (height - 220 - y) / rows.length) : 0
  rows.forEach((row) => line(ctx, row, (y += step), Math.min(48, step * 0.75), font, inner))

  if (art.footer) line(ctx, art.footer, height - 150, 44, font, inner)
  line(ctx, "intercurso.app", height - 80, 34, font, inner)
}
