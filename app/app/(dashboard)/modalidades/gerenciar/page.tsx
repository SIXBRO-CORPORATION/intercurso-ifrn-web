import type { Metadata } from "next"
import { ModalityAdminView } from "@/features/modality/components/modality-admin-view"

export const metadata: Metadata = { title: "Gerenciar modalidades | Intercurso IFRN" }

export default function ManageModalitiesPage() {
  return <ModalityAdminView />
}
