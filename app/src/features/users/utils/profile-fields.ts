import type { SessionUser } from "@/core/auth/session-store"

export function toProfileFields({ matricula, email, atleta }: SessionUser) {
  return [
    { label: "Matrícula", value: matricula },
    { label: "E-mail", value: email || "Não informado" },
    { label: "Atleta", value: atleta ? "Sim" : "Não" },
  ]
}
