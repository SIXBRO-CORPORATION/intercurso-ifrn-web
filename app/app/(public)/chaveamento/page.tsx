import type { Metadata } from "next"
import { BracketView } from "@/features/bracket/components/bracket-view"

export const metadata: Metadata = { title: "Chaveamento | Intercurso IFRN" }

export default function ChaveamentoPage() {
  return <BracketView />
}
