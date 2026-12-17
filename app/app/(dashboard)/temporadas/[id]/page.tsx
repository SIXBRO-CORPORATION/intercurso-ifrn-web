import type { Metadata } from "next"
import { href } from "@/core/routes/route-registry"
import { SeasonDetailView } from "@/features/season/components/season-detail-view"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Temporada | Intercurso IFRN" }

export default async function SeasonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <Page title="Temporada" back={{ href: href("seasons"), label: "Temporadas" }}>
      <SeasonDetailView id={id} />
    </Page>
  )
}
