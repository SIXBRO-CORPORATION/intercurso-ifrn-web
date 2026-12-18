import { format, isValid, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"

export type MemberRole = "Dono" | "Capitão" | "Membro"

/** O dono pode ser o capitão e acumula os dois papéis; quem não tem nenhum é "Membro". */
export function getMemberRoles(team: Pick<TeamDetail, "owner_id" | "captain_id">, member: Pick<TeamMember, "user_id">): MemberRole[] {
    const roles: MemberRole[] = []
    if (team.owner_id === member.user_id) roles.push("Dono")
    if (team.captain_id === member.user_id) roles.push("Capitão")
    return roles.length ? roles : ["Membro"]
}

/** Dono, depois capitão, depois os demais pela ordem de chegada. */
export function sortMembers(team: Pick<TeamDetail, "owner_id" | "captain_id" | "members">) {
    const weight = (member: TeamMember) => (team.owner_id === member.user_id ? 0 : team.captain_id === member.user_id ? 1 : 2)
    return [...team.members].sort((a, b) => weight(a) - weight(b))
}

const parse = (value: string | null | undefined) => {
    const date = value ? parseISO(value) : null
    return date && isValid(date) ? date : null
}

/** "Entrou em 12/11/2026"; sem data válida, nada. */
export function joinedAtLabel(value: string | null | undefined) {
    const date = parse(value)
    return date ? `Entrou em ${format(date, "dd/MM/yyyy", { locale: ptBR })}` : null
}

/** "Sábado, 12 de dezembro, 15:30"; sem data, "Data a definir". */
export function nextMatchWhen(value: string | null | undefined) {
    const date = parse(value)
    if (!date) return "Data a definir"
    const text = format(date, "EEEE, d 'de' MMMM, HH:mm", { locale: ptBR })
    return text[0].toUpperCase() + text.slice(1)
}
