import type { Metadata } from "next"
import { ModalityAdminView } from "@/features/modality/components/modality-admin-view"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Gerenciar modalidades | Intercurso IFRN" }

export default function ManageModalitiesPage() {
  return (
    <Page title="Gerenciar modalidades">
      <ModalityAdminView />
    </Page>
  )
}
