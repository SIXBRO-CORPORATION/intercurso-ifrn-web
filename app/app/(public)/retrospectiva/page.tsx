import type { Metadata } from "next"
import { RetrospectiveView } from "@/features/retrospective"

export const metadata: Metadata = { title: "Retrospectiva | Intercurso IFRN" }

export default function RetrospectivaPage() {
  return <RetrospectiveView />
}
