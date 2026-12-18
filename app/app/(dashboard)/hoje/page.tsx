import type { Metadata } from "next"
import { MonitorMatchListView } from "@/features/match/components/monitor-match-list-view"

export const metadata: Metadata = { title: "Hoje | Intercurso IFRN" }

export default function HojePage() {
  return <MonitorMatchListView />
}
