import type { Metadata } from "next"
import { Suspense } from "react"
import { MatchListSkeleton } from "@/features/match/components/match-list-skeleton"
import { MatchListView } from "@/features/match/components/match-list-view"

export const metadata: Metadata = { title: "Jogos | Intercurso IFRN" }

export default function PartidasPage() {
  return (
    <Suspense fallback={<MatchListSkeleton />}>
      <MatchListView />
    </Suspense>
  )
}
