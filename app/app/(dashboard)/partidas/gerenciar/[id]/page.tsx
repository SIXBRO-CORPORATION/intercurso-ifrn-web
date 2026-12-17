import type { Metadata } from "next"
import { href } from "@/core/routes/route-registry"
import { MatchConsoleView } from "@/features/match/components/management/match-console-view"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Console da partida | Intercurso IFRN" }

export default async function ManageMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <Page title="Console da partida" back={{ href: href("manageMatches"), label: "Partidas" }}>
      <MatchConsoleView id={id} />
    </Page>
  )
}
