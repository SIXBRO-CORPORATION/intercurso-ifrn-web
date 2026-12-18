// shortcut: lembrado só neste navegador; se precisar valer entre aparelhos, o backend tem que guardar.
const key = (bracketId: string) => `intercurso:draw-seen:${bracketId}`

export function isDrawSeen(bracketId: string) {
  try {
    return localStorage.getItem(key(bracketId)) === "1"
  } catch {
    return false
  }
}

export function markDrawSeen(bracketId: string) {
  try {
    localStorage.setItem(key(bracketId), "1")
  } catch {
    // Armazenamento bloqueado: a revelação só reaparece na próxima visita.
  }
}
