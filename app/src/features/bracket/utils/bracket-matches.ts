import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { BracketDetail, BracketMatch } from "../schemas/bracket-schema"

export const matchStatusLabel = { SCHEDULED: "Agendada", IN_PROGRESS: "Ao vivo", FINISHED: "Encerrada" } as const

export function formatMatchDate(value: string | null | undefined) {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? format(date, "dd/MM, HH:mm", { locale: ptBR }) : "Data a definir"
}

export type TeamOption = { id: string; name: string }

// Equipes que o chaveamento conhece: as dos grupos e as que já aparecem nas partidas.
export function bracketTeams(bracket: Pick<BracketDetail, "groups" | "matches">): TeamOption[] {
  const teams = new Map<string, string>()
  for (const group of bracket.groups) for (const team of group.teams) teams.set(team.team_id, team.team_name ?? "Equipe sem nome")
  for (const match of bracket.matches) {
    if (match.team1_id) teams.set(match.team1_id, match.team1_name ?? teams.get(match.team1_id) ?? "Equipe sem nome")
    if (match.team2_id) teams.set(match.team2_id, match.team2_name ?? teams.get(match.team2_id) ?? "Equipe sem nome")
  }
  return [...teams].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
}

export type MatchEdit = { team1Id: string; team2Id: string; scheduledDate: string; location: string }

// Só envia o que mudou (o PATCH mantém o campo omitido). undefined = nada a salvar.
export function toMatchChange(match: Pick<BracketMatch, "team1_id" | "team2_id" | "scheduled_date">, edit: MatchEdit, initialDate: string) {
  const change = {
    team1Id: edit.team1Id && edit.team1Id !== match.team1_id ? edit.team1Id : undefined,
    team2Id: edit.team2Id && edit.team2Id !== match.team2_id ? edit.team2Id : undefined,
    scheduledDate: edit.scheduledDate && edit.scheduledDate !== initialDate ? new Date(edit.scheduledDate).toISOString() : undefined,
    location: edit.location.trim() || undefined,
  }
  return Object.values(change).some((value) => value !== undefined) ? change : undefined
}
