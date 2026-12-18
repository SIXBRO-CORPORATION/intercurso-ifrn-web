import { isAxiosError } from "axios"

/** `forbidden` e `not_found` são telas de "sem acesso"; `session` e `retry` podem ser tentados de novo. */
export type TeamLoadErrorKind = "forbidden" | "not_found" | "session" | "retry"

export function getTeamLoadErrorKind(error: unknown): TeamLoadErrorKind {
    if (!isAxiosError(error) || !error.response) return "retry"
    const { status, data } = error.response
    if (status === 401) return "session"
    if (status === 403) return "forbidden"
    if (status === 404) return "not_found"
    // O backend responde "Time não encontrado" e "Você não tem permissão para visualizar este time" com 400.
    const message = status === 400 && typeof data?.error === "string" ? data.error : ""
    if (/não encontrad/i.test(message)) return "not_found"
    if (/permissão/i.test(message)) return "forbidden"
    return "retry"
}

const GENERIC = "Não foi possível concluir agora. Tente novamente."

/**
 * Mensagem de uma ação sobre a equipe (capitão, remover, sair, excluir, novo convite). O backend
 * responde as regras de negócio com `error` em português; as demais falhas ficam genéricas.
 */
export function parseTeamActionError(error: unknown) {
    if (!isAxiosError(error) || !error.response) return GENERIC
    const { status, data } = error.response
    if (status === 401) return "Sua sessão expirou. Entre novamente para continuar."
    if (status === 404) return "Essa equipe ou esse integrante não existe mais. Atualize a página."
    if ((status === 400 || status === 403 || status === 409) && typeof data?.error === "string" && data.error) return data.error
    return GENERIC
}
