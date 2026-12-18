import type { Metadata } from "next"
import { ActivityView } from "@/features/notifications"

export const metadata: Metadata = { title: "Atividade | Intercurso IFRN" }

export default function AtividadePage() {
  return <ActivityView />
}
