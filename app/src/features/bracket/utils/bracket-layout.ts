import type { BracketRound } from "./bracket-rounds"

export const CARD = { width: 224, height: 92 }
const COLUMN = 264
const ROW = 130
const TOP = 36
export const THIRD_PLACE_GAP = 195

type Placed = { id: string; x: number; y: number }

/**
 * Posição de cada partida do mata-mata, com a rodada centralizada na altura da maior.
 * A API não diz qual partida alimenta qual, então só há linha quando a rodada seguinte tem um único jogo.
 */
export function layoutRounds(rounds: BracketRound[]) {
  const most = Math.max(1, ...rounds.map((round) => round.matches.length))
  const span = most * ROW
  const placed = rounds.map((round, column) =>
    round.matches.map<Placed>((match, i) => ({
      id: match.match_id,
      x: column * COLUMN,
      y: TOP + (span * (i + 0.5)) / round.matches.length - ROW / 2,
    })),
  )
  const lines = placed.flatMap((round, column) => {
    const next = placed[column + 1]
    if (next?.length !== 1) return []
    const to = next[0].y + CARD.height / 2
    return round.map(({ x, y }) => `M${x + CARD.width} ${y + CARD.height / 2}H${x + CARD.width + 20}V${to}H${next[0].x}`)
  })
  return {
    placed: new Map(placed.flat().map((item) => [item.id, item])),
    lines,
    title: { x: rounds.length * COLUMN, y: TOP + span / 2 - ROW / 2 - 14 },
    finalY: TOP + span / 2 - ROW / 2,
    width: rounds.length * COLUMN + CARD.width,
    height: TOP + span,
  }
}
