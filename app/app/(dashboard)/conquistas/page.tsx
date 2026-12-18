import type { Metadata } from "next"
import { BadgesView } from "@/features/retrospective"

export const metadata: Metadata = { title: "Conquistas | Intercurso IFRN" }

export default function ConquistasPage() {
  return <BadgesView />
}
