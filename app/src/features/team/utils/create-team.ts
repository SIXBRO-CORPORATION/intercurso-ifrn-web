import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { isAxiosError } from "axios"
import { href } from "@/core/routes/route-registry"
import { TEAM_PHOTO_MAX_BYTES, TEAM_PHOTO_TYPES } from "../constants"

const GENERIC = "Não foi possível criar a equipe. Tente novamente."

export function validateTeamPhoto(file: Pick<File, "type" | "size">) {
    if (!TEAM_PHOTO_TYPES.includes(file.type)) return "Envie uma imagem PNG, JPG ou WEBP."
    if (file.size > TEAM_PHOTO_MAX_BYTES) return "A foto deve ter no máximo 5 MB."
    return null
}

export function buildInviteUrl(origin: string, token: string) {
    return `${origin}${href("teamInvite", { token })}`
}

export function parseCreateTeamError(error: unknown) {
    if (!isAxiosError(error) || !error.response) return GENERIC
    const { status, data } = error.response
    if (status === 401 || status === 403) return "Sua sessão expirou. Entre novamente para criar a equipe."
    if (status === 422) return "Confira o nome e a foto da equipe."
    if ((status === 400 || status === 409) && typeof data?.error === "string" && data.error) return data.error
    return GENERIC
}

/** Quantos ainda faltam para o mínimo da modalidade, contando quem já está dentro. */
export function missingMembers(minMembers: number, members: number) {
    return Math.max(minMembers - members, 0)
}

export function membersInsideLabel(members: number, minMembers: number) {
    return `${members} de ${minMembers} ${members === 1 ? "já está dentro" : "já estão dentro"}`
}

/** Prazo da arte do convite: "Até sexta, 20 dez". Sem data válida, nada. */
export function inviteDeadlineLabel(value: string | null | undefined) {
    const date = value ? new Date(value) : null
    if (!date || Number.isNaN(date.getTime())) return null
    const weekday = format(date, "EEEE", { locale: ptBR }).split("-")[0]
    return `Até ${weekday}, ${format(date, "d MMM", { locale: ptBR }).replace(".", "")}`
}

export function inviteMessage(teamName: string, modalityName: string, missing: number) {
    const need = missing > 0 ? ` Faltam ${missing}.` : ""
    return `Bora fechar o ${modalityName.toLowerCase()} da ${teamName}?${need} Entra pelo link:`
}
