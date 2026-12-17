import type { Metadata } from "next"
import { CreateSeasonForm } from "@/features/season/components/create-season-form"
import { Page } from "@/shared/components/page"
import { href } from "@/core/routes/route-registry"

export const metadata: Metadata = { title: "Nova temporada | Intercurso IFRN" }

export default function CreateSeasonPage() {
  return (
    <Page title="Nova temporada" back={{ href: href("seasons"), label: "Temporadas" }} backAbove>
      <CreateSeasonForm />
    </Page>
  )
}
