import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { isAxiosError } from "axios"
import { href } from "@/core/routes/route-registry"
import { TEAM_PHOTO_MAX_BYTES, TEAM_PHOTO_TYPES } from "../constants"

const GENERIC = "Não foi possível criar a equipe. Tente novamente."

/** O backend recusa nome repetido na modalidade com 400 e esta mensagem. */
export function isTeamNameTakenError(error: unknown) {
    if (!isAxiosError(error) || error.response?.status !== 400) return false
    const message = error.response.data?.error
    return typeof message === "string" && message.startsWith("Já existe uma equipe com este nome")
}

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

/** "handebol" para "Handebol feminino": o esporte sem o recorte de gênero. */
const sportOf = (modalityName: string) => modalityName.replace(/\s+(feminino|masculino|misto)$/i, "").toLocaleLowerCase("pt-BR")

/** "Bora fechar o handebol da Química? Faltam 2 e as inscrições vão até sexta. Entra pelo link 👇" */
export function inviteMessage(teamName: string, modalityName: string, missing: number, deadlineWeekday?: string | null) {
    const parts = [missing > 0 && `Faltam ${missing}`, deadlineWeekday && `as inscrições vão até ${deadlineWeekday}`].filter(Boolean)
    const details = parts.length ? ` ${parts.join(" e ")}.` : ""
    return `Bora fechar o ${sportOf(modalityName)} da ${teamName}?${details} Entra pelo link 👇`
}

type ModalityRule = { min_members: number; max_members: number; gender_mode: string; min_male_members?: number | null; min_female_members?: number | null }

const plural = (count: number, singular: string, pluralForm: string) => `${count} ${count === 1 ? singular : pluralForm}`

/** "7 a 14 atletas, 3 equipes até agora"; na mista, "5 a 10, mínimo 2 de cada gênero". */
export function modalityOptionLabel(rule: ModalityRule, teamsCount: number | null) {
    const size = rule.min_members === rule.max_members ? `${rule.max_members}` : `${rule.min_members} a ${rule.max_members}`
    if (rule.gender_mode === "MIXED") {
        const male = rule.min_male_members ?? 0
        const female = rule.min_female_members ?? 0
        if (male && male === female) return `${size}, mínimo ${male} de cada gênero`
        const parts = [male && plural(male, "homem", "homens"), female && plural(female, "mulher", "mulheres")].filter(Boolean)
        return parts.length ? `${size}, mínimo ${parts.join(" e ")}` : size
    }
    const athletes = `${size} atletas`
    return teamsCount === null ? athletes : `${athletes}, ${plural(teamsCount, "equipe", "equipes")} até agora`
}

const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR")

/** Próxima variação livre do nome: "Química B", depois "Química C" e assim por diante. */
export function suggestTeamName(name: string, takenNames: string[]) {
    const taken = new Set(takenNames.map(normalizeName))
    for (let code = 66; code <= 90; code++) {
        const candidate = `${name.trim()} ${String.fromCharCode(code)}`
        if (!taken.has(normalizeName(candidate))) return candidate
    }
    return null
}

/** "Já existe uma Química no handebol feminino. Que tal Química B?"; null quando o nome está livre. */
export function nameConflictMessage(name: string, modalityName: string, takenNames: string[]) {
    if (!normalizeName(name) || !takenNames.some((taken) => normalizeName(taken) === normalizeName(name))) return null
    const suggestion = suggestTeamName(name, takenNames)
    return `Já existe uma ${name.trim()} no ${modalityName.toLocaleLowerCase("pt-BR")}.${suggestion ? ` Que tal ${suggestion}?` : ""}`
}
