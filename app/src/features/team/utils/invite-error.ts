import { isAxiosError } from "axios"

/**
 * Por que o convite não pôde ser aberto ou aceito. `session` e `retry` podem ser tentados de novo;
 * os demais são bloqueios de regra de negócio, que repetir o pedido não muda.
 */
export type InviteErrorKind = "not_found" | "inactive" | "full" | "already_member" | "other_team" | "gender" | "closed" | "blocked" | "session" | "retry"

export type InviteError = { kind: InviteErrorKind; message: string }

const GENERIC = "Não foi possível concluir agora. Tente novamente."

const MESSAGES: Record<Exclude<InviteErrorKind, "blocked" | "retry">, string> = {
    not_found: "Esse convite não existe. Confira o link com quem o enviou.",
    inactive: "Esse convite não está mais ativo. Peça um novo link ao dono da equipe.",
    full: "Essa equipe já está completa.",
    already_member: "Você já faz parte dessa equipe.",
    other_team: "Você já está em outra equipe dessa modalidade.",
    gender: "Essa equipe não aceita o seu gênero nessa modalidade.",
    closed: "As inscrições não estão abertas.",
    session: "Sua sessão expirou. Entre novamente para continuar.",
}

/** Palavras que o backend usa em cada bloqueio, já sem acento e em minúsculas. */
const RULES: [Exclude<InviteErrorKind, "blocked" | "retry" | "session">, RegExp][] = [
    ["other_team", /outra equipe|outro time|mesma modalidade|um (time|equipe) (nessa|nesta|dessa|desta) modalidade/],
    ["already_member", /ja (e|eh) (membro|integrante)|ja (faz parte|pertence)|ja esta (na|nesta) equipe/],
    ["full", /cheia|completa|lotada|limite (maximo )?de (membros|integrantes)|numero maximo/],
    ["gender", /genero|sexo/],
    ["closed", /inscric(ao|oes)/],
    ["inactive", /inativo|nao esta (mais )?ativo|desativado|expirado|revogado/],
    ["not_found", /nao (foi )?encontrad|inexistente|invalido/],
]

const normalize = (text: string) =>
    text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()

function classify(message: string) {
    const text = normalize(message)
    return RULES.find(([, pattern]) => pattern.test(text))?.[0] ?? null
}

/**
 * Traduz o erro de abrir (GET) ou aceitar (POST) um convite. O backend responde bloqueios com
 * 400/403/404/409 e `error` em português; o texto é só classificado, e a mensagem mostrada é
 * a nossa. Um bloqueio que não reconhecemos mostra o texto do backend.
 */
export function parseInviteError(error: unknown): InviteError {
    if (!isAxiosError(error) || !error.response) return { kind: "retry", message: GENERIC }
    const { status, data } = error.response
    if (status === 401) return { kind: "session", message: MESSAGES.session }
    if (status === 404) return { kind: "not_found", message: MESSAGES.not_found }

    const backendMessage = typeof data?.error === "string" ? data.error : ""
    if (status === 400 || status === 403 || status === 409) {
        const kind = classify(backendMessage)
        if (kind) return { kind, message: MESSAGES[kind] }
        if (backendMessage) return { kind: "blocked", message: backendMessage }
    }
    return { kind: "retry", message: GENERIC }
}

/** Bloqueio de regra: repetir o pedido não muda o resultado. */
export const isInviteBlock = (kind: InviteErrorKind) => kind !== "retry" && kind !== "session"
