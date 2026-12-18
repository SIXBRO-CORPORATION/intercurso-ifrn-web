"use client"

import { CalendarClock, Check, Clock, Undo2 } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { href } from "@/core/routes/route-registry"
import { FollowMatchButton } from "@/features/notifications"
import { Avatar } from "@/shared/components/ui/avatar"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import { format, isValid, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { nextMatchWhen } from "../utils/team-detail"
import type { TeamViewer } from "../utils/team-permissions"
import { daysLeftLabel, memberLine, shortName } from "../utils/team-room"
import { getDonationLabel, getDonationProgress, getPendingDonors, getReturnToDraftPermission, joinNames } from "../utils/team-submission"
import { LineupButton } from "./lineup-button"
import { MemberAvatar } from "./member-avatar"

const NO_MEMBER = "—"

/** "seg, 15 dez, 09:40"; sem data válida, nada. */
function submittedAtLabel(value: string | null | undefined) {
    const date = value ? parseISO(value) : null
    return date && isValid(date) ? format(date, "EEE, d MMM, HH:mm", { locale: ptBR }).replace(/\.(?=,)/g, "") : null
}

type Props = { team: TeamDetail; viewer: TeamViewer; now: Date }

/** "4 de 7 doações confirmadas": quem já doou, quem falta. */
export function DonationsProgress({ team }: Pick<Props, "team">) {
    const progress = getDonationProgress(team)
    const pending = getPendingDonors(team)
    return (
        <section aria-label="Doações do time" className="flex flex-col gap-4 rounded-xl bg-muted p-6">
            <span className="text-[1.375rem] leading-7 font-extrabold">{getDonationLabel(progress)}</span>
            <ul aria-label="Integrantes" className="flex flex-wrap gap-2.5">
                {team.members.map((member) => (
                    <li key={member.user_id} className={cn(!member.has_donated && "opacity-45")}>
                        <MemberAvatar teamName={team.name} name={member.name} photo={member.photo} className="size-13" />
                    </li>
                ))}
            </ul>
            <div role="progressbar" aria-label="Doações confirmadas" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.confirmed} className="h-1.5 rounded-full bg-selected">
                <div className="h-full rounded-full bg-live" style={{ width: `${progress.total ? (progress.confirmed / progress.total) * 100 : 0}%` }} />
            </div>
            {pending.length > 0 && <span className="type-small text-muted-foreground">Faltam {joinNames(pending.map((member) => shortName(member.name)))}</span>}
        </section>
    )
}

/** Doação de cada integrante. A frequência vem do SUAP e a API da equipe não a expõe. */
export function DonationsList({ team, viewer, now, title = "Doações" }: Props & { title?: string }) {
    return (
        <section aria-labelledby="team-donations-title" className="flex flex-col gap-5 rounded-2xl bg-card p-6">
            <div className="flex items-baseline justify-between gap-3">
                <h2 id="team-donations-title" className="type-h2">
                    {title}
                </h2>
                <span className="type-small text-faint">Só o time vê esta lista</span>
            </div>
            <ul className="flex flex-col gap-0.5">
                {team.members.map((member) => (
                    <li key={member.user_id} className="flex min-h-16 items-center gap-3.5 rounded-[0.875rem] px-3">
                        <MemberAvatar teamName={team.name} name={member.name} photo={member.photo} />
                        <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-[0.9375rem] leading-5 font-bold">{member.name}</span>
                            <span className="type-small font-semibold text-muted-foreground">{memberLine(team, member, viewer.userId, now) || NO_MEMBER}</span>
                        </span>
                        <Badge variant={member.has_donated ? "success" : "neutral"}>{member.has_donated ? "Confirmada" : "Pendente"}</Badge>
                    </li>
                ))}
            </ul>
        </section>
    )
}

type Step = { title: string; detail: string; done: boolean }

function steps(team: TeamDetail): Step[] {
    const progress = getDonationProgress(team)
    const submittedAt = submittedAtLabel(team.submitted_at)
    return [
        { title: "Inscrita", detail: submittedAt ? `${submittedAt}. O time fechou.` : "O time fechou.", done: true },
        { title: "Doações", detail: `${progress.confirmed} de ${progress.total} confirmadas`, done: progress.complete },
        { title: "Frequência mínima", detail: "Vem do SUAP, 75% para todas", done: false },
        {
            title: "Aprovação da organização",
            detail: team.status === "APPROVED" ? "Aprovada" : team.status === "REJECTED" ? "Pediu um ajuste" : "Depois das doações e da frequência",
            done: team.status === "APPROVED",
        },
    ]
}

/** Etapas da inscrição; o dono pode reabrir o time enquanto está em análise. */
export function SubmissionTimeline({ team, viewer, onReopen }: Pick<Props, "team" | "viewer"> & { onReopen: () => void }) {
    const reopen = getReturnToDraftPermission(team, viewer)
    return (
        <section aria-labelledby="team-timeline-title" className="flex flex-col gap-5 rounded-2xl bg-card p-6">
            <h2 id="team-timeline-title" className="type-h2">
                Inscrição
            </h2>
            <ol className="flex flex-col gap-4">
                {steps(team).map((step) => (
                    <li key={step.title} className="flex items-start gap-3">
                        <span aria-hidden className={cn("mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-full", step.done ? "bg-live text-live-foreground" : "bg-selected text-faint")}>
                            {step.done ? <Check className="size-3.5" /> : <Clock className="size-3.5" />}
                        </span>
                        <span className="flex flex-col">
                            <span className="text-sm leading-5 font-bold">{step.title}</span>
                            <span className="text-xs text-muted-foreground">{step.detail}</span>
                        </span>
                    </li>
                ))}
            </ol>
            {reopen.state === "allowed" && team.status === "SUBMITTED" && (
                <Button type="button" variant="secondary" className="self-start" onClick={onReopen}>
                    <Undo2 aria-hidden /> Reabrir o time
                </Button>
            )}
        </section>
    )
}

/** A doação de quem está olhando, quando faz parte do time. */
export function YourDonation({ team, viewer }: Pick<Props, "team" | "viewer">) {
    const me = team.members.find((member) => member.user_id === viewer.userId)
    if (!me) return null
    return (
        <section aria-labelledby="team-your-donation" className="flex flex-col gap-3 rounded-2xl bg-card p-6">
            <div className="flex items-center justify-between gap-3">
                <h2 id="team-your-donation" className="type-h2">
                    Sua doação
                </h2>
                <Badge variant={me.has_donated ? "success" : "neutral"}>{me.has_donated ? "Confirmada" : "Pendente"}</Badge>
            </div>
            <p className="text-muted-foreground">1 kg de alimento não perecível</p>
        </section>
    )
}

/** "Precisa de ajuste": o pedido da organização e como resolver. */
export function AdjustPanel({ team, viewer, registrationEnd, now, onReopen }: Pick<Props, "team" | "viewer" | "now"> & { registrationEnd: string | null | undefined; onReopen: () => void }) {
    const reopen = getReturnToDraftPermission(team, viewer)
    const left = daysLeftLabel(registrationEnd, now)
    return (
        <section aria-labelledby="team-adjust-title" className="flex flex-col gap-5 rounded-2xl bg-warning-soft p-6">
            <div className="flex flex-col gap-2">
                <h2 id="team-adjust-title" className="type-h2 text-warning">
                    A organização pediu um ajuste
                </h2>
                <blockquote className="text-text-secondary">{team.rejection_reason ? `“${team.rejection_reason}”` : "A organização não informou o motivo. Procure a coordenação de esportes."}</blockquote>
            </div>
            <div className="flex flex-col gap-3">
                <h3 className="font-extrabold">Como resolver</h3>
                <ol className="flex flex-col gap-2.5">
                    {["Reabra o time: o link volta a funcionar.", "Ajuste quem precisar e inscreva de novo.", "As doações voltam a pendente e são confirmadas outra vez."].map((text, index) => (
                        <li key={text} className="flex items-start gap-3">
                            <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-selected text-xs font-extrabold">
                                {index + 1}
                            </span>
                            <span className="text-text-secondary">{text}</span>
                        </li>
                    ))}
                </ol>
            </div>
            {reopen.state === "allowed" && (
                <Button type="button" className="self-start" onClick={onReopen}>
                    <Undo2 aria-hidden /> Reabrir o time
                </Button>
            )}
            {left && <p className="type-small text-muted-foreground">{left === "falta 1 dia" ? "Falta 1 dia" : `Faltam ${left.replace("faltam ", "")}`} para o fim das inscrições</p>}
        </section>
    )
}

/** "Aprovada": a equipe está no campeonato, com a estreia e as ações de divulgar. */
export function ApprovedPanel({ team }: Pick<Props, "team">) {
    const match = team.next_match
    return (
        <section aria-labelledby="team-approved-title" className="flex flex-col gap-6 rounded-2xl bg-live-soft p-7">
            <div className="flex items-center gap-5">
                <Avatar name={team.name} src={resolvePhotoSrc(team.photo)} className="size-20 text-[1.625rem]" />
                <div className="flex flex-col gap-1">
                    <span className="type-overline text-live">APROVADA</span>
                    <h2 id="team-approved-title" className="type-h1">
                        A {team.name} está no Intercurso.
                    </h2>
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 rounded-xl bg-card p-5">
                <span aria-hidden className="grid size-12 place-items-center rounded-full bg-muted">
                    <CalendarClock className="size-5" />
                </span>
                <div className="min-w-45 flex-1">
                    <span className="type-overline text-muted-foreground">ESTREIA</span>
                    <p className="type-h3">{match?.opponent_name ? `vs ${match.opponent_name}` : "Adversário a definir"}</p>
                    <p className="type-small font-semibold text-muted-foreground">{nextMatchWhen(match?.scheduled_date)}</p>
                </div>
                {match && (
                    <Button asChild variant="secondary">
                        <Link href={href("match", { id: match.match_id })}>Ver partida</Link>
                    </Button>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <LineupButton team={team} />
                {match && <FollowMatchButton matchId={match.match_id} label="Avisar quando a estreia começar" />}
            </div>
        </section>
    )
}
