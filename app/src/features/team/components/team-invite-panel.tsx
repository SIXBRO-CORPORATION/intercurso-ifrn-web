"use client"

import { useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import { Check, Copy, RefreshCw, Share2 } from "lucide-react"
import { Button } from "@/shared/components/ui/button"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { buildInviteUrl } from "../utils/create-team"
import type { Permission } from "../utils/team-permissions"

const REASON_ID = "team-invite-reason"

type Props = { team: TeamDetail; regenerate: Permission; onRegenerate: () => void }

/** Convite para o dono e o monitor: link, QR Code, compartilhar e gerar outro. */
export function TeamInvitePanel({ team, regenerate, onRegenerate }: Props) {
    const [copied, setCopied] = useState(false)
    if (!team.invite_token) return null

    const url = buildInviteUrl(window.location.origin, team.invite_token)
    const canShare = typeof navigator.share === "function"
    const blocked = regenerate.state === "blocked"

    function copy() {
        navigator.clipboard.writeText(url).then(
            () => setCopied(true),
            () => setCopied(false),
        )
    }

    function share() {
        navigator.share({ title: `Entre na ${team.name}`, url }).catch(() => undefined)
    }

    return (
        <section aria-labelledby="team-invite-title" className="flex flex-col gap-5 rounded-2xl bg-card p-7">
            <div className="flex flex-col gap-1">
                <h2 id="team-invite-title" className="type-h2">
                    Convite
                </h2>
                <p className="text-muted-foreground">Quem abrir o link ou ler o QR Code pode entrar na equipe.</p>
            </div>
            {/* Os módulos usam a cor do fundo da página sobre uma placa clara, que dá a margem silenciosa do QR Code. */}
            <div className="mx-auto w-fit rounded-xl bg-foreground p-3 text-background">
                <QRCodeSVG value={url} size={176} fgColor="currentColor" bgColor="transparent" title={`QR Code do convite da ${team.name}`} />
            </div>
            <div className="flex items-center gap-3 rounded-[0.875rem] border border-border bg-background py-3 pr-3 pl-4 max-sm:flex-col max-sm:items-stretch">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text-secondary">{url}</span>
                <Button type="button" onClick={copy}>
                    {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copiado" : "Copiar link"}
                </Button>
            </div>
            <span role="status" className="sr-only">
                {copied ? "Link do convite copiado." : ""}
            </span>
            <div className="flex flex-wrap gap-2">
                {canShare && (
                    <Button type="button" variant="secondary" onClick={share}>
                        <Share2 aria-hidden /> Compartilhar
                    </Button>
                )}
                {regenerate.state !== "hidden" && (
                    <Button type="button" variant="secondary" disabled={blocked} aria-describedby={blocked ? REASON_ID : undefined} onClick={onRegenerate}>
                        <RefreshCw aria-hidden /> Gerar novo convite
                    </Button>
                )}
            </div>
            {blocked && (
                <p id={REASON_ID} className="type-small text-muted-foreground">
                    {regenerate.reason}
                </p>
            )}
        </section>
    )
}
