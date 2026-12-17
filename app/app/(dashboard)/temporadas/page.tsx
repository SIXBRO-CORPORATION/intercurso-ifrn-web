import type { Metadata } from "next"
import { SeasonList } from "@/features/season/components/season-list"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Temporadas | Intercurso IFRN" }

export default function SeasonsPage() {
  return (
    <Page title="Temporadas">
      <SeasonList />
    </Page>
  )
}
