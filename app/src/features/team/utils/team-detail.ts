import { format, isValid, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"

/** Dono, depois capitão, depois os demais pela ordem de chegada. */
export function sortMembers(team: Pick<TeamDetail, "owner_id" | "captain_id" | "members">) {
    const weight = (member: TeamMember) => (team.owner_id === member.user_id ? 0 : team.captain_id === member.user_id ? 1 : 2)
    return [...team.members].sort((a, b) => weight(a) - weight(b))
}

const parse = (value: string | null | undefined) => {
    const date = value ? parseISO(value) : null
    return date && isValid(date) ? date : null
}

/** "Sábado, 12 de dezembro, 15:30"; sem data, "Data a definir". */
export function nextMatchWhen(value: string | null | undefined) {
    const date = parse(value)
    if (!date) return "Data a definir"
    const text = format(date, "EEEE, d 'de' MMMM, HH:mm", { locale: ptBR })
    return text[0].toUpperCase() + text.slice(1)
}
