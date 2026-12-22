import type { Metadata } from "next"
import { StudentTodayView } from "@/features/home/components/student-today-view"

export const metadata: Metadata = { title: "Início | Intercurso IFRN" }

export default function InicioPage() {
  return <StudentTodayView />
}
