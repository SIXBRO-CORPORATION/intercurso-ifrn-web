"use client"

import { useState } from "react"
import Image from "next/image"
import { Check } from "lucide-react"
import logo from "@/assets/logo-intercurso_branca.png"
import type { Modality } from "@/features/modality"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import type { CreatedTeam } from "../schemas/team-schema"
import { buildInviteUrl, inviteDeadlineLabel, inviteMessage, membersInsideLabel, missingMembers } from "../utils/create-team"

type Props = {
    team: CreatedTeam
    modality: Modality
    /** Quem criou: o primeiro rosto da arte. */
    ownerName: string | undefined
    registrationEnd: string | null | undefined
}

// Quem criou a equipe já conta como integrante.
const MEMBERS = 1
// A fileira de vagas cabe na largura da arte até aqui.
const MAX_SLOTS = 7

function initials(name: string | undefined) {
    const words = name?.trim().split(/\s+/) ?? []
    return ((words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0]?.slice(0, 2)) || "?").toUpperCase()
}

const ICON = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const

function CopyIcon() {
    return (
        <svg aria-hidden {...ICON} className="size-4.5">
            <rect x="8" y="8" width="12" height="12" rx="2" />
            <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
        </svg>
    )
}

function ShareIcon() {
    return (
        <svg aria-hidden {...ICON} className="size-5.5">
            <path d="M4 12l16-8-6 16-2.5-6.5z" />
        </svg>
    )
}

function InviteArt({ team, modality, ownerName, registrationEnd }: Props) {
    const missing = missingMembers(modality.min_members, MEMBERS)
    const deadline = inviteDeadlineLabel(registrationEnd)
    const slots = Math.min(missing, MAX_SLOTS - MEMBERS)

    return (
        <div
            role="img"
            aria-label={`Arte do convite: ${team.name} precisa de você${missing ? `, faltam ${missing}` : ""}`}
            className="relative flex aspect-[4/5] w-100 max-w-full flex-col justify-between overflow-hidden rounded-[1.625rem] bg-warning p-6 text-background"
        >
            <svg aria-hidden viewBox="0 0 200 250" className="absolute inset-0 size-full">
                <path d="M120 60h80M150 30v90M120 120h80M170 160a40 40 0 0 1 0 80" className="stroke-warning-line" strokeWidth={2} fill="none" />
            </svg>
            <div className="relative flex items-center justify-between">
                <Image src={logo} alt="" width={24} height={41} className="h-10.25 w-auto invert" />
                <span className="rounded-full bg-background px-2.75 py-1 text-xs font-extrabold tracking-[0.08em] text-warning">CONVITE</span>
            </div>
            {missing > 0 && (
                <div aria-hidden className="absolute -inset-x-5 top-[26%] -rotate-5 overflow-hidden bg-background py-1.5 text-sm font-extrabold tracking-[0.06em] whitespace-nowrap text-warning">
                    {Array.from({ length: 8 }, () => `FALTAM ${missing}`).join(" ")}
                </div>
            )}
            <div className="relative flex flex-col gap-2.75">
                <span className="type-small font-extrabold tracking-[0.08em] uppercase">{modality.name}</span>
                <span className="text-5xl leading-[2.875rem] font-extrabold tracking-[-0.03em] wrap-break-word">
                    {team.name} precisa de <span className="underline decoration-4 underline-offset-4">você.</span>
                </span>
                <span aria-hidden className="flex items-center">
                    <span className="grid size-9.25 place-items-center rounded-full border-2 border-warning bg-background text-xs font-extrabold text-warning">
                        {initials(ownerName)}
                    </span>
                    {Array.from({ length: slots }, (_, index) => (
                        <span key={index} className="ml-1 grid size-9.25 place-items-center rounded-full border-2 border-dashed border-background text-[1.0625rem] font-extrabold">
                            +
                        </span>
                    ))}
                </span>
            </div>
            <div className="type-small relative flex justify-between border-t-2 border-background pt-2.75 font-extrabold">
                <span>{membersInsideLabel(MEMBERS, modality.min_members)}</span>
                {deadline && <span>{deadline}</span>}
            </div>
        </div>
    )
}

export function CreateTeamInviteStep(props: Props) {
    const { team, modality } = props
    const url = team.invite_token ? buildInviteUrl(window.location.origin, team.invite_token) : null
    const [message, setMessage] = useState(() => inviteMessage(team.name, modality.name, missingMembers(modality.min_members, MEMBERS)))
    const [copied, setCopied] = useState(false)
    const canShare = typeof navigator.share === "function"
    const text = `${message.trim()} ${url ?? ""}`.trim()

    function copy() {
        navigator.clipboard.writeText(text).then(
            () => setCopied(true),
            () => setCopied(false),
        )
    }

    function share() {
        navigator.share({ title: `${team.name} precisa de você`, text: message.trim(), url: url ?? undefined }).catch(() => undefined)
    }

    return (
        <div className="flex flex-wrap items-start gap-8">
            <div className="flex min-w-0 flex-[0_1_26.25rem] flex-col items-center gap-4">
                <InviteArt {...props} />
            </div>
            <div className="flex min-w-0 flex-[1_1_27.5rem] flex-col gap-5">
                {url ? (
                    <section className="flex flex-col gap-5 rounded-2xl bg-card p-7">
                        <div className="flex items-baseline justify-between gap-3">
                            <h2 className="type-h2">Mensagem</h2>
                            <span className="text-xs text-faint">Vai junto com o link</span>
                        </div>
                        <label htmlFor="team-invite-message" className="sr-only">
                            Mensagem do convite
                        </label>
                        <textarea
                            id="team-invite-message"
                            rows={3}
                            value={message}
                            onChange={(event) => {
                                setMessage(event.target.value)
                                setCopied(false)
                            }}
                            className="w-full resize-none rounded-[0.875rem] border border-border-strong bg-muted p-4 leading-5.5 text-foreground outline-none focus-visible:border-foreground"
                        />
                        <div className="flex items-center gap-3 rounded-[0.875rem] border border-border bg-background py-3 pr-3 pl-4 max-sm:flex-col max-sm:items-stretch">
                            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text-secondary">{url}</span>
                            <Button type="button" className="px-6 text-base" onClick={copy}>
                                {copied ? <Check aria-hidden /> : <CopyIcon />} {copied ? "Copiado" : "Copiar convite"}
                            </Button>
                        </div>
                        <span role="status" className="sr-only">
                            {copied ? "Convite copiado. Cole no grupo do time." : ""}
                        </span>
                        {canShare && (
                            <button
                                type="button"
                                onClick={share}
                                className="flex flex-col items-start gap-2.5 rounded-lg bg-muted p-4.5 text-left outline-none hover:bg-selected focus-visible:ring-3 focus-visible:ring-ring"
                            >
                                <ShareIcon />
                                <span className="flex flex-col gap-0.5">
                                    <span className="font-extrabold">Compartilhar</span>
                                    <span className="text-xs leading-4 text-muted-foreground">WhatsApp, Instagram e outros</span>
                                </span>
                            </button>
                        )}
                    </section>
                ) : (
                    <Alert variant="warning">
                        <AlertTitle>O link do convite não foi gerado.</AlertTitle>
                        <AlertDescription>A equipe foi criada. Fale com a organização para receber o link.</AlertDescription>
                    </Alert>
                )}
            </div>
        </div>
    )
}
