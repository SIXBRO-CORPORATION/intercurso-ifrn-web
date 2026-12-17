import type { Metadata } from "next"
import { href } from "@/core/routes/route-registry"
import { CreateSeasonForm } from "@/features/season/components/create-season-form"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Criar temporada | Intercurso IFRN" }

export default function CreateSeasonPage() {
  return (
    <Page title="Nova temporada" back={{ href: href("seasons"), label: "Temporadas" }}>
      <CreateSeasonForm />
    </Page>
  )
}
