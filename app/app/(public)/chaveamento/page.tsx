import type { Metadata } from "next"
import { BracketView } from "@/features/bracket/components/bracket-view"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Tabela | Intercurso IFRN" }

export default async function ChaveamentoPage({ searchParams }: PageProps<"/chaveamento">) {
  const { bracket } = await searchParams
  return (
    <Page title="Tabela">
      <BracketView initialId={typeof bracket === "string" ? bracket : undefined} />
    </Page>
  )
}
