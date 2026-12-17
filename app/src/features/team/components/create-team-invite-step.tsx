"use client"

import { useState } from "react"
import Image from "next/image"
import { Check, Copy } from "lucide-react"
import logo from "@/assets/logo-intercurso_branca.png"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import type { CreatedTeam } from "../schemas/team-schema"
import { buildInviteUrl } from "../utils/create-team"

export function CreateTeamInviteStep({ team }: { team: CreatedTeam }) {
    const [copied, setCopied] = useState(false)
    const url = team.invite_token ? buildInviteUrl(window.location.origin, team.invite_token) : null

    function copy() {
        if (!url) return
        navigator.clipboard.writeText(url).then(
            () => setCopied(true),
            () => setCopied(false),
        )
    }

    return (
        <div className="space-y-5">
            <div className="flex flex-col gap-4 rounded-3xl bg-warning p-6 text-background">
                <div className="flex items-center justify-between">
                    <Image src={logo} alt="" width={24} height={41} className="h-10 w-auto invert" />
                    <span className="rounded-full bg-background px-3 py-1 text-xs font-extrabold tracking-[0.08em] text-warning">CONVITE</span>
                </div>
                <p className="text-[2.25rem] leading-none font-extrabold tracking-[-0.03em] wrap-break-word sm:text-5xl">
                    {team.name} precisa de <span className="underline decoration-4 underline-offset-4">você.</span>
                </p>
            </div>
            {url ? (
                <div className="space-y-2.5">
                    <label htmlFor="team-invite-link" className="font-bold">
                        Link do convite
                    </label>
                    <div className="flex items-center gap-3 rounded-[0.875rem] border border-border bg-background py-3 pr-3 pl-4 max-sm:flex-col max-sm:items-stretch">
                        <input
                            id="team-invite-link"
                            readOnly
                            value={url}
                            className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-text-secondary outline-none"
                            onFocus={(event) => event.target.select()}
                        />
                        <Button type="button" onClick={copy}>
                            {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copiado" : "Copiar convite"}
                        </Button>
                    </div>
                    <p role="status" className="type-small text-muted-foreground">
                        {copied ? "Link copiado. Cole no grupo do time." : "Quem tiver o link pode pedir para entrar na equipe."}
                    </p>
                </div>
            ) : (
                <Alert variant="warning">
                    <AlertTitle>O link do convite não foi gerado.</AlertTitle>
                    <AlertDescription>A equipe foi criada. Fale com a organização para receber o link.</AlertDescription>
                </Alert>
            )}
        </div>
    )
}
