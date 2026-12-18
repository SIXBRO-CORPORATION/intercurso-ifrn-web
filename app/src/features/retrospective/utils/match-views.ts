import { recordViews } from "../repositories/retrospective-repository"

const KEY = "intercurso:match-views"

function pending(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : []
  } catch {
    return []
  }
}

/**
 * Guarda o jogo visto e, com a pessoa logada, envia o que está guardado.
 * O visitante fica só no navegador até entrar.
 */
export async function syncMatchViews(matchId: string | null, authenticated: boolean) {
  const ids = [...new Set([...pending(), ...(matchId ? [matchId] : [])])].slice(-200)
  if (!ids.length) return
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
    if (!authenticated) return
    await recordViews(ids)
    localStorage.removeItem(KEY)
  } catch {
    // Fica guardado para a próxima tentativa.
  }
}
