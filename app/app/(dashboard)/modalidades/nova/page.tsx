import type { Metadata } from "next"
import { CreateModalityForm } from "@/features/modality/components/create-modality-form"
import { Page } from "@/shared/components/page"
import { href } from "@/core/routes/route-registry"

export const metadata: Metadata = { title: "Nova modalidade | Intercurso IFRN" }

export default function CreateModalityPage() {
  return (
    <Page title="Nova modalidade" back={{ href: href("manageModalities"), label: "Modalidades" }} backAbove>
      <CreateModalityForm />
    </Page>
  )
}
