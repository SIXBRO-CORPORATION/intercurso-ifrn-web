import type { Art } from "@/features/share"
import type { MatchDetail } from "../types/match"
import { isVolleyMatch, matchTitle } from "./match-card"

const teams = (match: MatchDetail): [string, string] => [match.team1?.name ?? "A definir", match.team2?.name ?? "A definir"]

export function goalArt(match: MatchDetail, goal: { player: string | null; team: string; score: [number, number]; clock: number | null }): Art {
  const volley = isVolleyMatch(match)
  return {
    tone: "green",
    tag: matchTitle(match),
    title: volley ? "PONTO." : "GOL.",
    band: volley ? "PONTO" : "GOL",
    subtitle: goal.player ?? goal.team,
    score: { teams: teams(match), values: [String(goal.score[0]), String(goal.score[1])] },
    footer: goal.clock === null ? undefined : `${Math.floor(goal.clock / 60)}' de jogo`,
  }
}

function penalties({ team1, team2 }: MatchDetail) {
  const [a, b] = [team1?.penalty_score ?? 0, team2?.penalty_score ?? 0]
  return a || b ? `Pênaltis: ${a} x ${b}` : undefined
}

/** Resultado; a final vira a arte de título. */
export function resultArt(match: MatchDetail): Art {
  const volley = isVolleyMatch(match)
  const values = [match.team1, match.team2].map((team) => String((volley ? team?.sets_won : team?.score) ?? 0)) as [string, string]
  const winner = [match.team1, match.team2].find((team) => team && team.team_id === match.winner_id)
  const champion = match.match_type === "FINAL" && !!winner
  return {
    tone: "black",
    tag: matchTitle(match),
    title: champion ? "CAMPEÃ" : "Fim de jogo",
    band: champion ? "CAMPEÃ" : undefined,
    subtitle: winner?.name ?? "Empate",
    score: { teams: teams(match), values },
    footer: penalties(match),
  }
}
