import type { Metadata } from "next"
import { CreateSeasonForm } from "@/features/season/components/create-season-form"
import { Page } from "@/shared/components/page"
import { href } from "@/core/routes/route-registry"

export const metadata: Metadata = { title: "Criar temporada | Intercurso IFRN" }

export default function CreateSeasonPage() {
  return (
    <Page title="Criar temporada" back={{ href: href("seasons"), label: "Temporadas" }}>
      <CreateSeasonForm />
    </Page>
  )
}
