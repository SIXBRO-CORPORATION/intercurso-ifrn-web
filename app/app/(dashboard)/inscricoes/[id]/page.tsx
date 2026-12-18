import type { Metadata } from "next"
import { TeamReviewView } from "@/features/team/components/team-review-view"

export const metadata: Metadata = { title: "Analisar equipe | Intercurso IFRN" }

export default async function AnalisarEquipePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    return <TeamReviewView teamId={id} />
}
