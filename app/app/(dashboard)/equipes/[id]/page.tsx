import type { Metadata } from "next"
import { TeamDetailView } from "@/features/team/components/team-detail-view"

export const metadata: Metadata = { title: "Equipe | Intercurso IFRN" }

export default async function EquipePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    return <TeamDetailView teamId={id} />
}
