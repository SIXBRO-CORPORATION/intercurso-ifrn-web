import { useSyncExternalStore } from "react"
import { hasRole } from "@/core/routes/match-route"
import { href } from "@/core/routes/route-registry"

export type ViewMode = "student" | "monitor" | "admin"

/** Tela inicial de cada visão. */
export const viewHome = (mode: ViewMode) => href(mode === "student" ? "studentHome" : mode === "monitor" ? "monitorMatches" : "seasons")

// Guarda "modo:id" de quem escolheu: outra conta no mesmo navegador começa como admin.
const KEY = "intercurso:view-mode"
const listeners = new Set<() => void>()
// Lido do storage uma vez: o que outra aba gravar não troca o modo desta ao navegar.
let choice: string | null | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

function read() {
  if (choice === undefined) {
    try {
      choice = localStorage.getItem(KEY)
    } catch {
      choice = null
    }
  }
  return choice
}

export function setViewMode(mode: ViewMode, userId: string) {
  choice = mode === "admin" ? null : `${mode}:${userId}`
  try {
    if (choice) localStorage.setItem(KEY, choice)
    else localStorage.removeItem(KEY)
  } catch {
    // storage indisponível: a escolha vale até recarregar
  }
  listeners.forEach((listener) => listener())
}

/** Só o admin escolhe a visão; monitor e aluno ficam na do próprio papel. Sem sessão, é a de aluno. */
export function useViewMode(userId: string | undefined, role: string | undefined): ViewMode {
  const chosen = useSyncExternalStore(subscribe, read, () => null)
  if (!hasRole(role, "MONITOR")) return "student"
  if (!hasRole(role, "ADMIN")) return "monitor"
  return (["student", "monitor"] as const).find((mode) => chosen === `${mode}:${userId}`) ?? "admin"
}
