import type { Metadata } from "next"
import { NewTeamView } from "@/features/team/components/new-team-view"

export const metadata: Metadata = { title: "Nova equipe | Intercurso IFRN" }

export default function NewTeamPage() {
    return <NewTeamView />
}
