import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { z } from "zod"
import { MatchConsoleView } from "@/features/match/components/match-console-view"

export const metadata: Metadata = { title: "Mesa | Intercurso IFRN" }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.guid().safeParse(id).success) notFound()
  return <MatchConsoleView id={id} />
}
