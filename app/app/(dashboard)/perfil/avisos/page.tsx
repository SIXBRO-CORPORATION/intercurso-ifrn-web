import type { Metadata } from "next"
import { NotificationSettingsView } from "@/features/notifications"

export const metadata: Metadata = { title: "Avisos | Intercurso IFRN" }

export default function AvisosPage() {
  return <NotificationSettingsView />
}
