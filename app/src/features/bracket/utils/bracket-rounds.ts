import type { BracketMatch } from "../schemas/bracket-schema"

export type BracketRound = { name: string; order: number; matches: BracketMatch[] }

// shortcut: a disputa de 3º lugar divide o round_order da final e vem antes só por ordem alfabética do nome; trocar por match_type se o backend renomear.
// round_order cresce da rodada mais distante da final até ela; partidas de grupo não têm rodada.
export function groupKnockoutRounds(matches: BracketMatch[]): BracketRound[] {
  const rounds = new Map<string, BracketRound>()
  for (const match of matches) {
    if (match.match_category !== "KNOCKOUT" || match.round_order == null) continue
    const key = `${match.round_order}|${match.round_name}`
    const round = rounds.get(key) ?? { name: match.round_name ?? "", order: match.round_order, matches: [] }
    round.matches.push(match)
    rounds.set(key, round)
  }
  return [...rounds.values()].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
}
