import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"

export type PendingDonation = { team: TeamDetail; member: TeamMember }

/** Doações que o balcão ainda pode confirmar: equipes enviadas ou aprovadas, integrante sem doação. */
export function buildPendingDonations(teams: TeamDetail[]): PendingDonation[] {
    return teams
        .filter((team) => team.status === "SUBMITTED" || team.status === "APPROVED")
        .flatMap((team) => team.members.filter((member) => !member.has_donated).map((member) => ({ team, member })))
        .sort((a, b) => a.member.name.localeCompare(b.member.name, "pt-BR"))
}

const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()

/** Busca sem acento nem caixa, pelo nome da pessoa ou da equipe. Todas as palavras precisam aparecer. */
export function filterPendingDonations(items: PendingDonation[], query: string) {
    const words = normalize(query).split(/\s+/).filter(Boolean)
    if (!words.length) return items
    return items.filter(({ team, member }) => {
        const text = normalize(`${member.name} ${team.name}`)
        return words.every((word) => text.includes(word))
    })
}

/** Move a seleção com as setas, sem sair da lista. */
export const moveSelection = (current: number, delta: number, size: number) => (size === 0 ? 0 : Math.min(size - 1, Math.max(0, current + delta)))
