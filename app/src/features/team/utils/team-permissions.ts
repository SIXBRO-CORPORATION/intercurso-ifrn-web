import { hasRole } from "@/core/routes/match-route"
import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"

/** Quem está olhando a equipe: o aluno da sessão ou um monitor/admin. */
export type TeamViewer = { userId: string | undefined; role: string | undefined }

/** Ação oculta (não se aplica), liberada ou bloqueada com o motivo a mostrar. */
export type Permission = { state: "hidden" } | { state: "allowed" } | { state: "blocked"; reason: string }

const HIDDEN: Permission = { state: "hidden" }
const ALLOWED: Permission = { state: "allowed" }
const blocked = (reason: string): Permission => ({ state: "blocked", reason })

export const LOCKED_REASON = "Depois do envio, a equipe fica fechada."
export const OWNER_LEAVE_REASON = "O dono não pode sair da equipe. Exclua a equipe se não quiser mais participar."

export const isStaff = (viewer: TeamViewer) => hasRole(viewer.role, "MONITOR")
export const isOwner = (team: Pick<TeamDetail, "owner_id">, viewer: TeamViewer) => !!viewer.userId && team.owner_id === viewer.userId
export const isMember = (team: Pick<TeamDetail, "members">, viewer: TeamViewer) => !!viewer.userId && team.members.some((member) => member.user_id === viewer.userId)

/** Os membros só mudam em rascunho; depois do envio, apenas o monitor altera. */
function canChangeMembers(team: Pick<TeamDetail, "status">, viewer: TeamViewer): Permission {
    return team.status === "DRAFT" || isStaff(viewer) ? ALLOWED : blocked(LOCKED_REASON)
}

/** Dono e monitor gerenciam; os demais não veem as ações de gestão. */
const manages = (team: Pick<TeamDetail, "owner_id">, viewer: TeamViewer) => isOwner(team, viewer) || isStaff(viewer)

export function getCaptainPermission(team: Pick<TeamDetail, "owner_id" | "captain_id" | "status">, viewer: TeamViewer, member: Pick<TeamMember, "user_id">): Permission {
    if (!manages(team, viewer) || team.captain_id === member.user_id) return HIDDEN
    return canChangeMembers(team, viewer)
}

export function getRemovePermission(team: Pick<TeamDetail, "owner_id" | "status">, viewer: TeamViewer, member: Pick<TeamMember, "user_id">): Permission {
    // O backend só aceita a remoção feita pelo dono, e só em rascunho.
    if (!isOwner(team, viewer)) return HIDDEN
    if (team.owner_id === member.user_id) return HIDDEN
    return team.status === "DRAFT" ? ALLOWED : blocked(LOCKED_REASON)
}

/** Sair só vale para quem está na equipe; o dono, que não pode sair, vê o motivo. */
export function getLeavePermission(team: Pick<TeamDetail, "owner_id" | "status" | "members">, viewer: TeamViewer): Permission {
    if (!isMember(team, viewer)) return HIDDEN
    if (isOwner(team, viewer)) return blocked(OWNER_LEAVE_REASON)
    return team.status === "DRAFT" ? ALLOWED : blocked(LOCKED_REASON)
}

export function getDeletePermission(team: Pick<TeamDetail, "owner_id" | "status">, viewer: TeamViewer): Permission {
    if (!manages(team, viewer)) return HIDDEN
    return canChangeMembers(team, viewer)
}

/** O convite chega só a quem gerencia; gerar outro segue a mesma regra de rascunho. */
export function getInvitePermission(team: Pick<TeamDetail, "owner_id" | "status" | "invite_token">, viewer: TeamViewer): Permission {
    if (!manages(team, viewer) || !team.invite_token) return HIDDEN
    return canChangeMembers(team, viewer)
}
