import type { BracketDetail, BracketMatch } from "../schemas/bracket-schema"

type Team = BracketDetail["groups"][number]["teams"][number]

export const playedMatches = ({ wins, draws, losses }: Pick<Team, "wins" | "draws" | "losses">) => wins + draws + losses

export function groupStatusLabel(name: string, matches: BracketMatch[]) {
  const group = matches.filter((match) => match.group_name === name)
  if (!group.length) return null
  const left = group.filter((match) => match.status !== "FINISHED").length
  if (!left) return "Encerrado"
  return left === 1 ? "1 jogo restante" : `${left} jogos restantes`
}

/** "+11", "0" ou "−4", com o sinal de menos tipográfico. */
export const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0")
