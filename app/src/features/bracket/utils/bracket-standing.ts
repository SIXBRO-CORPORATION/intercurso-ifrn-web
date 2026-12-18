import type { BracketDetail, BracketMatch } from "../schemas/bracket-schema"

type Group = BracketDetail["groups"][number]

const UNNAMED = "Equipe sem nome"
const isKnockout = (match: BracketMatch) => match.match_category === "KNOCKOUT"

const names = (teams: Group["teams"]) => teams.map((team) => team.team_name ?? UNNAMED).join(" ou ")

export type Slot = { key: string; names: string; detail: string; guaranteed: boolean; teamIds: string[] }

/** Vagas do mata-mata antes do sorteio. Null quando não há o que mostrar. */
export function qualification(bracket: BracketDetail) {
  const places = bracket.classified_per_group
  if (bracket.format !== "GROUP_STAGE_KNOCKOUT" || !places || !bracket.groups.length) return null
  if (bracket.matches.some((match) => isKnockout(match) && (match.team1_id || match.team2_id))) return null
  if (bracket.groups.some((group) => group.teams.some((team) => team.best_position == null || team.worst_position == null))) return null

  const slots: Slot[] = []
  const openGroups = new Set<string>()
  let decided = 0

  for (const group of bracket.groups) {
    const guaranteed = group.teams.filter((team) => team.worst_position! <= places)
    for (const team of guaranteed) {
      const { best_position: best, worst_position: worst } = team
      const position = best === worst ? `${best}º` : worst! - best! === 1 ? `${best}º ou ${worst}º` : `entre ${best}º e ${worst}º`
      slots.push({ key: team.team_id, names: names([team]), detail: `${position} do ${group.name}, garantida`, guaranteed: true, teamIds: [team.team_id] })
    }
    decided += guaranteed.length

    const open = places - guaranteed.length
    if (open <= 0) continue
    const candidates = group.teams.filter((team) => team.best_position! <= places && team.worst_position! > places)
    openGroups.add(group.name)
    slots.push({
      key: `${group.group_id}-open`,
      names: names(candidates),
      detail: `${open} ${open === 1 ? "vaga" : "vagas"} do ${group.name} em disputa`,
      guaranteed: false,
      teamIds: candidates.map((team) => team.team_id),
    })
  }

  const pending = bracket.matches.filter((match) => match.match_category === "GROUP" && match.status !== "FINISHED" && openGroups.has(match.group_name ?? ""))
  return { decided, total: places * bracket.groups.length, slots, pending }
}

/** Confrontos sorteados que ainda dá para revelar: primeira rodada, com o mata-mata sem começar. */
export function drawnTies(bracket: BracketDetail): BracketMatch[] {
  if (bracket.format !== "GROUP_STAGE_KNOCKOUT") return []
  const knockout = bracket.matches.filter((match) => isKnockout(match) && match.match_type !== "THIRD_PLACE")
  if (knockout.some((match) => match.status !== "SCHEDULED")) return []
  const fed = new Set(knockout.map((match) => match.next_match_id))
  const firstRound = Math.min(...knockout.map((match) => match.round_order ?? 0))
  const linked = knockout.some((match) => match.next_match_id)
  return knockout.filter((match) => match.team1_id && match.team2_id && (linked ? !fed.has(match.match_id) : (match.round_order ?? 0) === firstRound))
}

/** De onde a equipe veio: "1º do Grupo A". */
export function groupOrigin(groups: Group[], teamId: string) {
  for (const group of groups) {
    const index = group.teams.findIndex((team) => team.team_id === teamId)
    if (index >= 0) return `${index + 1}º do ${group.name}`
  }
  return null
}

function side(match: BracketMatch, teamId: string) {
  const first = match.team1_id === teamId
  if (!first && match.team2_id !== teamId) return null
  const mine = first ? match.team1_score : match.team2_score
  const theirs = first ? match.team2_score : match.team1_score
  const penalties = first ? [match.team1_penalty_score, match.team2_penalty_score] : [match.team2_penalty_score, match.team1_penalty_score]
  const shootout = penalties[0] != null && penalties[1] != null ? ` (${penalties[0]} x ${penalties[1]} nos pênaltis)` : ""
  return {
    mine,
    theirs,
    opponent: (first ? match.team2_name : match.team1_name) ?? UNNAMED,
    score: mine != null && theirs != null ? `${mine} x ${theirs}${shootout}` : "",
  }
}

const stageOf = (match: BracketMatch) => (isKnockout(match) ? match.round_name : match.group_name) ?? ""

export function campaign(bracket: Pick<BracketDetail, "matches">, teamId: string) {
  const games = bracket.matches
    // Vaga direta (bye) é uma partida encerrada sem adversária: não é jogo.
    .filter((match) => match.status === "FINISHED" && match.team1_id && match.team2_id)
    .sort((a, b) => Number(isKnockout(a)) - Number(isKnockout(b)) || (a.round_order ?? 0) - (b.round_order ?? 0))
    .flatMap((match) => {
      const mine = side(match, teamId)
      return mine ? [{ id: match.match_id, stage: stageOf(match), won: match.winner_id === teamId, ...mine }] : []
    })
  return {
    games,
    wins: games.filter((game) => game.won).length,
    scored: games.reduce((total, game) => total + (game.mine ?? 0), 0),
    conceded: games.reduce((total, game) => total + (game.theirs ?? 0), 0),
  }
}

/** Fase em que a equipe parou, ou null se ela segue viva. */
export function elimination(bracket: BracketDetail, teamId: string) {
  const third = bracket.matches.find((match) => match.match_type === "THIRD_PLACE" && side(match, teamId)) ?? null
  const lost = bracket.matches.find(
    (match) => isKnockout(match) && match.match_type !== "THIRD_PLACE" && match.status === "FINISHED" && !!match.winner_id && match.winner_id !== teamId && side(match, teamId),
  )
  if (lost) return { stage: lost.round_name ?? "Mata-mata", loss: side(lost, teamId), third }

  const places = bracket.classified_per_group
  const out = bracket.format === "GROUP_STAGE_KNOCKOUT" && !!places && bracket.groups.some((group) => group.teams.some((team) => team.team_id === teamId && (team.best_position ?? 0) > places))
  return out ? { stage: "Fase de grupos", loss: null, third: null } : null
}

/** Campeã, vice e 3º, nessa ordem. Null enquanto não houver campeã. */
export function podium(bracket: BracketDetail): { id: string; name: string }[] | null {
  const winnerOf = (match: BracketMatch) => ({ id: match.winner_id!, name: (match.winner_id === match.team1_id ? match.team1_name : match.team2_name) ?? UNNAMED })
  const decided = (type: string) => bracket.matches.find((match) => match.match_type === type && match.status === "FINISHED" && match.winner_id)

  const final = decided("FINAL")
  if (final) {
    const champion = winnerOf(final)
    const loserFirst = final.team1_id !== final.winner_id
    const runnerUp = { id: (loserFirst ? final.team1_id : final.team2_id)!, name: (loserFirst ? final.team1_name : final.team2_name) ?? UNNAMED }
    const third = decided("THIRD_PLACE")
    return [champion, runnerUp, ...(third ? [winnerOf(third)] : [])]
  }

  const points = bracket.format === "ROUND_ROBIN" || bracket.format === "TRIANGULAR"
  // O backend não marca o chaveamento como FINISHED: vale o que os jogos dizem.
  const over = bracket.matches.length > 0 && bracket.matches.every((match) => match.status === "FINISHED")
  if (!points || !over || bracket.groups.length !== 1) return null
  return bracket.groups[0].teams.slice(0, 3).map((team) => ({ id: team.team_id, name: team.team_name ?? UNNAMED }))
}

export type TreeNode = { match: BracketMatch; feeders: TreeNode[] }

/** Árvore do mata-mata a partir da final (sem o 3º lugar). Null sem `next_match_id`. */
export function knockoutTree(matches: BracketMatch[]): TreeNode[] | null {
  const knockout = matches.filter((match) => isKnockout(match) && match.match_type !== "THIRD_PLACE")
  if (!knockout.some((match) => match.next_match_id)) return null
  const node = (match: BracketMatch): TreeNode => ({ match, feeders: knockout.filter((other) => other.next_match_id === match.match_id).map(node) })
  return knockout.filter((match) => !match.next_match_id).map(node)
}
