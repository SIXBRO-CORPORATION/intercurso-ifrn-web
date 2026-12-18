import type { Metadata } from "next"
import { TeamInviteView } from "@/features/team/components/team-invite-view"

export const metadata: Metadata = { title: "Convite | Intercurso IFRN" }

export default async function ConvitePage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params
    return <TeamInviteView token={token} />
}
