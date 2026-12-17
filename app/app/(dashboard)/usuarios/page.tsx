import type { Metadata } from "next"
import { UserAdminView } from "@/features/users/components/user-admin-view"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Usuários | Intercurso IFRN" }

export default function ManageUsersPage() {
  return (
    <Page title="Usuários">
      <UserAdminView />
    </Page>
  )
}
