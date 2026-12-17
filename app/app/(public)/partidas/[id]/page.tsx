import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { z } from "zod"
import { MatchDetailView } from "@/features/match/components/match-detail-view"

export const metadata: Metadata = { title: "Partida | Intercurso IFRN" }

export default async function PartidaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // O backend só usa UUID; sem isto, /partidas/gerenciar cairia aqui como se fosse uma partida.
  if (!z.guid().safeParse(id).success) notFound()
  return <MatchDetailView id={id} />
}
