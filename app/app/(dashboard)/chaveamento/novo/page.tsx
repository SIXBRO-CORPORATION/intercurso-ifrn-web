import type { Metadata } from "next"
import { CreateBracketView } from "@/features/bracket/components/create-bracket-view"
import { Page } from "@/shared/components/page"
import { href } from "@/core/routes/route-registry"

export const metadata: Metadata = { title: "Criar chaveamento | Intercurso IFRN" }

export default function CreateBracketPage() {
  return (
    <Page title="Criar chaveamento" back={{ href: href("bracket"), label: "Tabela" }}>
      <CreateBracketView />
    </Page>
  )
}
