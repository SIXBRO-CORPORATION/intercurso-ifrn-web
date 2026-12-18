import type { Metadata } from "next"
import { UserAdminView } from "@/features/users/components/user-admin-view"

export const metadata: Metadata = { title: "Usuários | Intercurso IFRN" }

export default function ManageUsersPage() {
  return <UserAdminView />
}
