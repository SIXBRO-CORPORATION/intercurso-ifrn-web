import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"
import { getShortfall, type SubmitRule } from "./team-submission"

/** A modalidade pode ainda não ter carregado: sem ela, só as doações entram na conta. */
export type ReviewRule = SubmitRule | null | undefined

export type ChecklistItem = { key: "members" | "donations" | "gender"; label: string; value: string; ok: boolean }

export const REJECT_REASON_MAX = 500

export function getDonationCount(team: Pick<TeamDetail, "members">) {
    return { confirmed: team.members.filter((member) => member.has_donated).length, total: team.members.length }
}

export const pendingDonors = (team: Pick<TeamDetail, "members">): TeamMember[] => team.members.filter((member) => !member.has_donated)

/** "Cota de gênero: 1 de 2 masc." Null quando a modalidade não é mista ou a cota está cumprida. */
export function getQuotaProblem(team: Pick<TeamDetail, "members">, rule: ReviewRule) {
    if (!rule || rule.gender_mode !== "MIXED") return null
    const shortfall = getShortfall(team, rule)
    const parts: string[] = []
    if (shortfall.male) {
        const have = (rule.min_male_members ?? 0) - shortfall.male
        parts.push(`${have} de ${rule.min_male_members} masc.`)
    }
    if (shortfall.female) {
        const have = (rule.min_female_members ?? 0) - shortfall.female
        parts.push(`${have} de ${rule.min_female_members} fem.`)
    }
    return parts.length ? { label: "Cota de gênero", value: parts.join(", ") } : null
}

/** Checklist da análise: integrantes, doações e, na modalidade mista, a cota de gênero. */
export function getChecklist(team: Pick<TeamDetail, "members">, rule: ReviewRule): ChecklistItem[] {
    const { confirmed, total } = getDonationCount(team)
    const items: ChecklistItem[] = []
    if (rule) items.push({ key: "members", label: "Integrantes", value: `${total} (mín. ${rule.min_members})`, ok: total >= rule.min_members })
    items.push({ key: "donations", label: "Doações", value: `${confirmed} de ${total}`, ok: total > 0 && confirmed === total })
    const quota = getQuotaProblem(team, rule)
    if (rule?.gender_mode === "MIXED") items.push({ key: "gender", label: "Cota de gênero", value: quota?.value ?? "cumprida", ok: !quota })
    return items
}

/** Por que não dá para aprovar, ou null. As regras que a tela sabe contar vêm antes do motivo do backend. */
export function getApproveBlockReason(team: TeamDetail, rule: ReviewRule): string | null {
    if (team.status !== "SUBMITTED") return null
    const failing = getChecklist(team, rule).find((item) => !item.ok)
    if (failing?.key === "members") return `A equipe tem ${failing.value}. Peça um ajuste para completar o time.`
    if (failing?.key === "gender") return `${failing.label}: ${failing.value}. Peça um ajuste para a equipe.`
    if (failing?.key === "donations") {
        const names = pendingDonors(team).map((member) => member.name)
        return `Faltam as doações de ${names.join(", ")}.`
    }
    if (team.can_approve === false) return team.approve_blocked_reason || "O backend não liberou a aprovação desta equipe."
    return null
}

export type QueueEntry = { kind: "ready" } | { kind: "blocked"; text: string; progress?: { confirmed: number; total: number } }

/** Linha da fila: "pronta" com o checklist fechado, "travada" com o motivo em uma frase. */
export function getQueueEntry(team: TeamDetail, rule: ReviewRule): QueueEntry {
    const items = getChecklist(team, rule)
    const members = items.find((item) => item.key === "members" && !item.ok)
    if (members && rule) {
        const missing = rule.min_members - team.members.length
        return { kind: "blocked", text: `${missing === 1 ? "Falta" : "Faltam"} ${missing} ${missing === 1 ? "integrante" : "integrantes"} (mín. ${rule.min_members})` }
    }
    const quota = getQuotaProblem(team, rule)
    if (quota) return { kind: "blocked", text: `${quota.label}: ${quota.value}` }
    if (items.some((item) => item.key === "donations" && !item.ok)) return { kind: "blocked", text: "doação é questão de tempo", progress: getDonationCount(team) }
    if (team.can_approve === false) return { kind: "blocked", text: team.approve_blocked_reason || "Aprovação bloqueada" }
    return { kind: "ready" }
}

/** Motivos prontos do pedido de ajuste: o rótulo vira chip e o texto preenche a mensagem. */
export const REJECT_PRESETS = [
    { label: "Frequência abaixo de 75%", message: "Há integrante com frequência abaixo de 75%. Substitua ou aguarde a atualização do SUAP." },
    { label: "Doação não entregue", message: "Há doações não entregues. Confirme com a organização e reenvie." },
    { label: "Cota de gênero", message: "A equipe não cumpre a cota de gênero da modalidade. Ajuste os integrantes e reenvie." },
    { label: "Nome inadequado", message: "O nome da equipe é inadequado. Escolha outro e reenvie." },
] as const

/** Erro de campo do motivo, ou null quando está dentro de 1 a 500 caracteres. */
export function getRejectReasonError(reason: string) {
    const length = reason.trim().length
    if (length === 0) return "Escreva o motivo para a equipe saber o que ajustar."
    if (length > REJECT_REASON_MAX) return `Use no máximo ${REJECT_REASON_MAX} caracteres.`
    return null
}
