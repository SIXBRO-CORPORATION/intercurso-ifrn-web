import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { z } from "zod"
import { MatchCorrectionsView } from "@/features/match/components/match-corrections-view"

export const metadata: Metadata = { title: "Corrigir lances | Intercurso IFRN" }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.guid().safeParse(id).success) notFound()
  return <MatchCorrectionsView id={id} />
}
