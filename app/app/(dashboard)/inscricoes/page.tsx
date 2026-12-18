import type { Metadata } from "next"
import { ReviewQueueView } from "@/features/team/components/review-queue-view"

export const metadata: Metadata = { title: "Inscrições | Intercurso IFRN" }

export default function InscricoesPage() {
    return <ReviewQueueView />
}
