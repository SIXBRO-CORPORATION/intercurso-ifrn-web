import { useSyncExternalStore } from "react"

export type ViewMode = "monitor" | "student"

// Guarda o id de quem escolheu ver como aluno: outra conta no mesmo navegador começa no modo monitor.
const KEY = "intercurso:view-mode"
const listeners = new Set<() => void>()
// Lido do storage uma vez: o que outra aba gravar não troca o modo desta ao navegar.
let studentId: string | null | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

function read() {
  if (studentId === undefined) {
    try {
      studentId = localStorage.getItem(KEY)
    } catch {
      studentId = null
    }
  }
  return studentId
}

export function setViewMode(mode: ViewMode, userId: string) {
  studentId = mode === "student" ? userId : null
  try {
    if (studentId) localStorage.setItem(KEY, studentId)
    else localStorage.removeItem(KEY)
  } catch {
    // storage indisponível: a escolha vale até recarregar
  }
  listeners.forEach((listener) => listener())
}

/** Visão escolhida por quem é monitor ou admin; só muda pelos botões "Ver como". Aluno ignora. */
export function useViewMode(userId: string | undefined): ViewMode {
  const chosenBy = useSyncExternalStore(subscribe, read, () => null)
  return userId && chosenBy === userId ? "student" : "monitor"
}
