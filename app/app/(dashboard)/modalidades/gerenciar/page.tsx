import type { Metadata } from "next"
import { href } from "@/core/routes/route-registry"
import { ModalityAdminView } from "@/features/modality/components/modality-admin-view"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Gerenciar modalidades | Intercurso IFRN" }

export default function ManageModalitiesPage() {
  return (
    <Page title="Gerenciar modalidades" back={{ href: href("modalities"), label: "Modalidades" }}>
      <ModalityAdminView />
    </Page>
  )
}
