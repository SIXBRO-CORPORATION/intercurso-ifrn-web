import type { TeamStatus } from "../schemas/team-schema"
import type { InviteErrorKind } from "../utils/invite-error"

export const TEAM_NAME_MIN = 3
export const TEAM_NAME_MAX = 60
export const TEAM_PHOTO_MAX_BYTES = 5 * 1024 * 1024
export const TEAM_PHOTO_TYPES: readonly string[] = ["image/png", "image/jpeg", "image/webp"]

export const TEAM_STATUS_LABELS: Record<TeamStatus, string> = {
    DRAFT: "Rascunho",
    SUBMITTED: "Em análise",
    APPROVED: "Aprovada",
    REJECTED: "Rejeitada",
}

export const TEAM_STATUS_VARIANTS = {
    DRAFT: "neutral",
    SUBMITTED: "warning",
    APPROVED: "success",
    REJECTED: "danger",
} as const satisfies Record<TeamStatus, "neutral" | "warning" | "success" | "danger">

/** Título da tela quando o convite não pode ser aceito; a explicação vem de `parseInviteError`. */
export const INVITE_BLOCK_TITLES: Partial<Record<InviteErrorKind, string>> = {
    not_found: "Convite não encontrado",
    inactive: "Convite inativo",
    full: "Equipe completa",
    other_team: "Você já está em outra equipe",
    gender: "Equipe indisponível para você",
    closed: "Inscrições fechadas",
    blocked: "Não foi possível entrar na equipe",
}
