import type { Modality } from "@/features/modality"
import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"
import { isOwner, type Permission, type TeamViewer } from "./team-permissions"

/** O que a modalidade exige da equipe para ser submetida. */
export type SubmitRule = Pick<Modality, "min_members" | "gender_mode" | "min_male_members" | "min_female_members">

export const REGISTRATION_CLOSED_REASON = "As inscrições foram encerradas. A equipe não pode mais ser enviada."
export const SUBMIT_FALLBACK_REASON = "A equipe ainda não cumpre os requisitos para ser enviada."

const plural = (count: number, singular: string, pluralForm: string) => `${count} ${count === 1 ? singular : pluralForm}`

const countByGender = (members: TeamMember[], gender: "MALE" | "FEMALE") => members.filter((member) => member.gender?.toUpperCase() === gender).length

export type MemberBreakdown = { total: number; male: number; female: number }

export function getMemberBreakdown(team: Pick<TeamDetail, "members">): MemberBreakdown {
    return { total: team.members.length, male: countByGender(team.members, "MALE"), female: countByGender(team.members, "FEMALE") }
}

/** Quanto falta para cada mínimo da modalidade; 0 quando já cumpre. */
export function getShortfall(team: Pick<TeamDetail, "members">, rule: SubmitRule) {
    const { total, male, female } = getMemberBreakdown(team)
    const mixed = rule.gender_mode === "MIXED"
    return {
        members: Math.max(0, rule.min_members - total),
        male: mixed ? Math.max(0, (rule.min_male_members ?? 0) - male) : 0,
        female: mixed ? Math.max(0, (rule.min_female_members ?? 0) - female) : 0,
    }
}

/** "Faltam 2 integrantes para o mínimo da modalidade (3 homens e 1 mulher)." Null quando nada falta. */
export function getShortfallReason(team: Pick<TeamDetail, "members">, rule: SubmitRule) {
    const { members, male, female } = getShortfall(team, rule)
    const parts: string[] = []
    if (male) parts.push(plural(male, "homem", "homens"))
    if (female) parts.push(plural(female, "mulher", "mulheres"))
    const genders = parts.length ? ` (faltam ${parts.join(" e ")})` : ""

    if (members) return `${members === 1 ? "Falta" : "Faltam"} ${plural(members, "integrante", "integrantes")} para o mínimo da modalidade${genders}.`
    if (parts.length) return `Faltam ${parts.join(" e ")} para o mínimo da modalidade mista.`
    return null
}

/**
 * Motivo que impede o envio, ou null. As regras que a tela sabe contar vêm primeiro, por serem
 * mais específicas; o motivo do backend cobre o que a tela não enxerga.
 */
export function getSubmitBlockReason(team: TeamDetail, rule: SubmitRule | null | undefined, registrationOpen: boolean) {
    if (!registrationOpen) return REGISTRATION_CLOSED_REASON
    const shortfall = rule ? getShortfallReason(team, rule) : null
    if (shortfall) return shortfall
    if (team.can_submit === false) return team.submit_blocked_reason || SUBMIT_FALLBACK_REASON
    return null
}

/** O botão aparece só para o dono de uma equipe em rascunho; bloqueado, leva o motivo. */
export function getSubmitPermission(team: TeamDetail, viewer: TeamViewer, rule: SubmitRule | null | undefined, registrationOpen: boolean): Permission {
    if (team.status !== "DRAFT") return { state: "hidden" }
    if (!isOwner(team, viewer)) return { state: "hidden" }
    const reason = getSubmitBlockReason(team, rule, registrationOpen)
    return reason ? { state: "blocked", reason } : { state: "allowed" }
}

/** Reabrir o time: só o dono, com a equipe em análise ou com ajuste pedido, e se o backend não disse que não. */
export function getReturnToDraftPermission(team: Pick<TeamDetail, "status" | "owner_id" | "can_return_to_draft">, viewer: TeamViewer): Permission {
    if ((team.status !== "SUBMITTED" && team.status !== "REJECTED") || !isOwner(team, viewer) || team.can_return_to_draft === false) return { state: "hidden" }
    return { state: "allowed" }
}

export type DonationProgress = { confirmed: number; total: number; pending: number; complete: boolean }

export function getDonationProgress(team: Pick<TeamDetail, "members">): DonationProgress {
    const total = team.members.length
    const confirmed = team.members.filter((member) => member.has_donated).length
    return { confirmed, total, pending: total - confirmed, complete: total > 0 && confirmed === total }
}

export const getDonationLabel = ({ confirmed, total }: DonationProgress) => `${confirmed} de ${total} ${total === 1 ? "doação confirmada" : "doações confirmadas"}`

/** Passos que o aluno acompanha depois do envio. */
export const SUBMITTED_NEXT_STEPS = [
    "Cada integrante faz a sua doação e o monitor confirma.",
    "O monitor analisa a equipe e aprova ou rejeita.",
    "Aprovada, a equipe entra no campeonato.",
] as const

/** O que muda ao inscrever. O prazo da doação não vem da API, por isso não entra no texto. */
export const SUBMIT_CONSEQUENCES = [
    { title: "O time fica fechado", description: "O link de convite para de funcionar e ninguém entra nem sai." },
    { title: "Cada uma faz a doação", description: "1 kg de alimento não perecível." },
    { title: "A organização aprova", description: "Com as doações e a frequência mínima de todas em dia." },
] as const

/** Quem ainda não doou, na ordem da equipe. */
export const getPendingDonors = (team: Pick<TeamDetail, "members">) => team.members.filter((member) => !member.has_donated)

/** "Julia, Marina e Sofia"; sem ninguém, nada. */
export function joinNames(names: string[]) {
    if (names.length < 2) return names[0] ?? ""
    return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`
}
