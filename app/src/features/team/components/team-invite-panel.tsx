"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Copy, QrCode } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { Button } from "@/shared/components/ui/button"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { buildInviteUrl, inviteDeadlineLabel } from "../utils/create-team"
import { InviteArt } from "./invite-art"

type Props = { team: TeamDetail; token: string; minMembers: number; registrationEnd: string | null | undefined }

/** Convite compacto da sala: a arte, o link e a porta para a página Chamar o time. */
export function TeamInvitePanel({ team, token, minMembers, registrationEnd }: Props) {
    const [copied, setCopied] = useState(false)
    const url = buildInviteUrl(window.location.origin, token)

    function copy() {
        navigator.clipboard.writeText(url).then(
            () => setCopied(true),
            () => setCopied(false),
        )
    }

    return (
        <section aria-labelledby="team-invite-title" className="flex flex-col gap-5 rounded-2xl bg-card p-6">
            <h2 id="team-invite-title" className="type-h2">
                Convite
            </h2>
            <div className="flex justify-center">
                <InviteArt
                    size="compact"
                    teamName={team.name}
                    modalityName={team.modality_name ?? ""}
                    memberNames={team.members.map((member) => member.name)}
                    minMembers={minMembers}
                    deadline={inviteDeadlineLabel(registrationEnd)}
                />
            </div>
            <div className="flex items-center gap-2 rounded-[0.875rem] border border-border bg-background py-2 pr-2 pl-3.5">
                <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-semibold text-text-secondary">{url.replace(/^https?:\/\//, "")}</span>
                <Button type="button" variant="secondary" size="icon-sm" className="rounded-full" aria-label="Copiar link" onClick={copy}>
                    {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                </Button>
            </div>
            <span role="status" className="sr-only">
                {copied ? "Link do convite copiado." : ""}
            </span>
            <Button asChild variant="secondary">
                <Link href={href("teamCall", { id: team.team_id })}>
                    <QrCode aria-hidden /> QR, story e mensagem
                </Link>
            </Button>
        </section>
    )
}
