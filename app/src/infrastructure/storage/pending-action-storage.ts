// Só ações conhecidas são retomadas: nada vem da URL nem é executado a partir do texto guardado.
const KEY = "intercurso:pending-action"
const TTL = 10 * 60_000

export function savePendingFollow(matchId: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ type: "follow-match", id: matchId, at: Date.now() }))
  } catch {
    // storage indisponível: a pessoa repete o clique depois do login
  }
}

/** True uma única vez, se havia um pedido recente para este jogo. */
export function takePendingFollow(matchId: string) {
  try {
    const action = JSON.parse(sessionStorage.getItem(KEY) ?? "null")
    if (action?.type !== "follow-match" || action.id !== matchId) return false
    sessionStorage.removeItem(KEY)
    return Date.now() - action.at < TTL
  } catch {
    return false
  }
}
