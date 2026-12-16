import type { Metadata } from "next"
import { BracketView } from "@/features/bracket/components/bracket-view"

export const metadata: Metadata = { title: "Chaveamento | Intercurso IFRN" }

export default async function ChaveamentoPage({ searchParams }: PageProps<"/chaveamento">) {
  const { bracket } = await searchParams
  return <BracketView initialId={typeof bracket === "string" ? bracket : undefined} />
}
