import type { Metadata } from "next"
import { CreateBracketView } from "@/features/bracket/components/create-bracket-view"

export const metadata: Metadata = { title: "Chaves | Intercurso IFRN" }

export default function CreateBracketPage() {
  return <CreateBracketView />
}
