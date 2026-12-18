import type { Metadata } from "next"
import { TeamCallView } from "@/features/team/components/team-call-view"

export const metadata: Metadata = { title: "Chamar o time | Intercurso IFRN" }

export default async function ChamarOTimePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    return <TeamCallView teamId={id} />
}
