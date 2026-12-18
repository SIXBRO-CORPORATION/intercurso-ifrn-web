import type { Metadata } from "next"
import { TeamRetrospectiveView } from "@/features/retrospective"

export const metadata: Metadata = { title: "Retrospectiva da equipe | Intercurso IFRN" }

export default async function RetrospectivaEquipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TeamRetrospectiveView id={id} />
}
