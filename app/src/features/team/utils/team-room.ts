import { differenceInCalendarDays, differenceInMinutes, format, isValid, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"

/** Quem entrou há menos disso ainda está "chegando": ganha destaque e o rótulo "agora". */
const FRESH_MINUTES = 5

/**
 * Fases da sala. A API só conhece DRAFT, SUBMITTED, APPROVED e REJECTED; "Montando" e "Fechado" são da tela:
 * o rascunho vira "Fechado" quando já tem o mínimo da modalidade e pode ser inscrito.
 */
export type RoomPhase = "building" | "closed" | "submitted" | "approved" | "adjust"

export const ROOM_PHASE_LABELS: Record<RoomPhase, string> = {
    building: "Montando",
    closed: "Fechado",
    submitted: "Em análise",
    approved: "Aprovada",
    adjust: "Precisa de ajuste",
}

type Size = { min_members: number; max_members: number }

export function getRoomPhase(team: Pick<TeamDetail, "status" | "members">, rule: Pick<Size, "min_members"> | null | undefined): RoomPhase {
    if (team.status === "SUBMITTED") return "submitted"
    if (team.status === "APPROVED") return "approved"
    if (team.status === "REJECTED") return "adjust"
    return rule && team.members.length >= rule.min_members ? "closed" : "building"
}

const toDate = (value: string | null | undefined) => {
    const date = value ? parseISO(value) : null
    return date && isValid(date) ? date : null
}

export function isFresh(member: Pick<TeamMember, "joined_at">, now: Date) {
    const date = toDate(member.joined_at)
    return !!date && differenceInMinutes(now, date) < FRESH_MINUTES && date <= now
}

const hour = (date: Date) => format(date, "HH:mm")

/** "agora", "há 20 min", "hoje, 10:12", "ontem, 19:42", "10 dez". */
export function activityTimeLabel(value: string | null | undefined, now: Date) {
    const date = toDate(value)
    if (!date) return ""
    const minutes = differenceInMinutes(now, date)
    if (minutes < FRESH_MINUTES) return "agora"
    if (minutes < 60) return `há ${minutes} min`
    const days = differenceInCalendarDays(now, date)
    if (days === 0) return `hoje, ${hour(date)}`
    if (days === 1) return `ontem, ${hour(date)}`
    return format(date, "d MMM", { locale: ptBR }).replace(".", "")
}

/** "Entrou agora", "Entrou ontem" ou, no resto do tempo, "Entrou pelo link". */
export function joinedLabel(value: string | null | undefined, now: Date) {
    const date = toDate(value)
    if (date && differenceInMinutes(now, date) < FRESH_MINUTES) return "Entrou agora"
    if (date && differenceInCalendarDays(now, date) === 1) return "Entrou ontem"
    return "Entrou pelo link"
}

/** "Ana Beatriz" para "Ana Beatriz Souza"; com dois nomes, o primeiro. */
export function shortName(name: string) {
    const words = name.trim().split(/\s+/)
    if (words.length >= 3) return words.slice(0, -1).join(" ")
    return words[0] ?? name
}

const captainLabel = (member: Pick<TeamMember, "gender">) => (member.gender?.toUpperCase() === "FEMALE" ? "Capitã" : "Capitão")

/** "Você, responsável", "Capitã", "Responsável"; sem papel e sem ser você, vira o "Entrou…" do integrante. */
export function memberLine(team: Pick<TeamDetail, "owner_id" | "captain_id">, member: TeamMember, viewerId: string | undefined, now: Date) {
    const roles: string[] = []
    if (team.owner_id === member.user_id) roles.push("Responsável")
    if (team.captain_id === member.user_id) roles.push(captainLabel(member))
    const role = roles.length ? roles.map((text, index) => (index ? text.toLowerCase() : text)).join(" e ") : null
    const you = viewerId && member.user_id === viewerId
    if (you) return role ? `Você, ${role.toLowerCase()}` : "Você"
    return role ?? joinedLabel(member.joined_at, now)
}

/** Quem chegou agora vem primeiro, depois o responsável, a capitã e os demais por ordem de entrada. */
export function sortRoomMembers(team: Pick<TeamDetail, "owner_id" | "captain_id" | "members">, now: Date) {
    const weight = (member: TeamMember) => (team.owner_id === member.user_id ? 1 : team.captain_id === member.user_id ? 2 : 3)
    const time = (member: TeamMember) => toDate(member.joined_at)?.getTime() ?? 0
    return [...team.members].sort((a, b) => {
        const fresh = Number(isFresh(b, now)) - Number(isFresh(a, now))
        return fresh || weight(a) - weight(b) || time(a) - time(b)
    })
}

export type ActivityItem = { id: string; text: string; time: string; fresh: boolean }

/** Quem entrou e quando, do mais recente ao mais antigo. A API não traz outros eventos, como troca de capitã. */
export function buildActivity(team: Pick<TeamDetail, "owner_id" | "members">, viewerId: string | undefined, now: Date, limit = 6): ActivityItem[] {
    return team.members
        .flatMap((member) => {
            const date = toDate(member.joined_at)
            if (!date) return []
            const owner = team.owner_id === member.user_id
            const who = member.user_id === viewerId ? "Você" : member.name
            const text = owner ? `${who} criou a equipe` : `${who} entrou pelo link`
            return [{ id: member.user_id, text, time: activityTimeLabel(member.joined_at, now), fresh: isFresh(member, now), at: date.getTime() }]
        })
        .sort((a, b) => b.at - a.at)
        .slice(0, limit)
        .map((item) => ({ id: item.id, text: item.text, time: item.time, fresh: item.fresh }))
}

export type RoomProgress = { total: number; min: number; max: number; emptySlots: number; percent: number }

export function getRoomProgress(team: Pick<TeamDetail, "members" | "max_members">, rule: Size): RoomProgress {
    const total = team.members.length
    return {
        total,
        min: rule.min_members,
        max: team.max_members ?? rule.max_members,
        emptySlots: Math.max(0, rule.min_members - total),
        percent: rule.min_members ? Math.min(100, Math.round((total / rule.min_members) * 100)) : 100,
    }
}

/** "sexta, 20 dez"; sem data válida, nada. */
export function deadlineLabel(value: string | null | undefined) {
    const date = toDate(value)
    if (!date) return null
    return `${format(date, "EEEE", { locale: ptBR }).split("-")[0]}, ${format(date, "d MMM", { locale: ptBR }).replace(".", "")}`
}

/** "(faltam 8 dias)"; no último dia ou depois, nada. */
export function daysLeftLabel(value: string | null | undefined, now: Date) {
    const date = toDate(value)
    const days = date ? differenceInCalendarDays(date, now) : 0
    if (days < 1) return null
    return days === 1 ? "falta 1 dia" : `faltam ${days} dias`
}

/** "sex", "sáb": três letras do dia da semana. */
const weekday = (date: Date) => format(date, "EEEE", { locale: ptBR }).slice(0, 3)

/** "sex, 12 dez, 23:59": prazo curto para o subtítulo do monitor. */
export function shortDeadlineLabel(value: string | null | undefined) {
    const date = toDate(value)
    if (!date) return null
    return `${weekday(date)}, ${format(date, "d MMM, HH:mm", { locale: ptBR }).replaceAll(".", "")}`
}

/** "ter, 9 dez": dia do envio da equipe. */
export function shortDayLabel(value: string | null | undefined) {
    const date = toDate(value)
    return date ? `${weekday(date)}, ${format(date, "d MMM", { locale: ptBR }).replaceAll(".", "")}` : null
}
