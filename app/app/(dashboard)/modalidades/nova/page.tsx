import type { Metadata } from "next"
import { CreateModalityForm } from "@/features/modality/components/create-modality-form"
import { Page } from "@/shared/components/page"
import { href } from "@/core/routes/route-registry"

export const metadata: Metadata = { title: "Cadastrar modalidade | Intercurso IFRN" }

export default function CreateModalityPage() {
  return (
    <Page title="Cadastrar modalidade" back={{ href: href("manageModalities"), label: "Modalidades" }}>
      <CreateModalityForm />
    </Page>
  )
}
