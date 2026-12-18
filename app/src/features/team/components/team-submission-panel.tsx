"use client"

import { BadgeCheck, CircleX, Hourglass, Send, Undo2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { getDonationLabel, getDonationProgress, SUBMITTED_NEXT_STEPS, type SubmitRule, getReturnToDraftPermission, getSubmitPermission } from "../utils/team-submission"
import type { TeamViewer } from "../utils/team-permissions"

const REASON_ID = "team-submit-reason"

type Props = {
    team: TeamDetail
    viewer: TeamViewer
    rule: SubmitRule | null | undefined
    registrationOpen: boolean
    onSubmit: () => void
    onReturnToDraft: () => void
}

function DonationProgress({ team }: { team: TeamDetail }) {
    const progress = getDonationProgress(team)
    return (
        <div className="flex flex-col gap-2">
            <p className="type-small font-semibold">{getDonationLabel(progress)}</p>
            <div
                role="progressbar"
                aria-label="Doações confirmadas"
                aria-valuemin={0}
                aria-valuemax={progress.total}
                aria-valuenow={progress.confirmed}
                className="h-2 overflow-hidden rounded-full bg-muted"
            >
                <div className="h-full rounded-full bg-primary" style={{ width: `${progress.total ? (progress.confirmed / progress.total) * 100 : 0}%` }} />
            </div>
        </div>
    )
}

/** Etapa da equipe no campeonato: o que falta para enviar, o que acontece depois e o resultado da análise. */
export function TeamSubmissionPanel({ team, viewer, rule, registrationOpen, onSubmit, onReturnToDraft }: Props) {
    const submit = getSubmitPermission(team, viewer, rule, registrationOpen)
    const back = getReturnToDraftPermission(team, viewer)

    if (team.status === "DRAFT") {
        if (submit.state === "hidden") return null
        const blocked = submit.state === "blocked"
        return (
            <section aria-labelledby="team-submission-title" className="flex flex-col items-start gap-3 rounded-2xl bg-card p-6">
                <h2 id="team-submission-title" className="type-h2">
                    Enviar para análise
                </h2>
                <p className="type-small text-muted-foreground">Com a equipe completa, envie para o monitor aprovar. Depois do envio, o convite é desativado.</p>
                <Button type="button" disabled={blocked} aria-describedby={blocked ? REASON_ID : undefined} onClick={onSubmit}>
                    <Send aria-hidden /> Enviar equipe
                </Button>
                {blocked && (
                    <p id={REASON_ID} className="type-small text-warning">
                        {submit.reason}
                    </p>
                )}
            </section>
        )
    }

    if (team.status === "SUBMITTED") {
        return (
            <section aria-labelledby="team-submission-title" className="flex flex-col gap-4 rounded-2xl bg-card p-6">
                <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-muted">
                        <Hourglass className="size-5" aria-hidden />
                    </span>
                    <h2 id="team-submission-title" className="type-h2">
                        Equipe em análise
                    </h2>
                </div>
                <ol className="type-small list-decimal space-y-1 pl-5 text-muted-foreground">
                    {SUBMITTED_NEXT_STEPS.map((step) => (
                        <li key={step}>{step}</li>
                    ))}
                </ol>
                <DonationProgress team={team} />
                {back.state === "allowed" && (
                    <Button type="button" variant="secondary" className="self-start" onClick={onReturnToDraft}>
                        <Undo2 aria-hidden /> Voltar para rascunho
                    </Button>
                )}
            </section>
        )
    }

    if (team.status === "REJECTED") {
        return (
            <Alert variant="destructive">
                <CircleX aria-hidden />
                <AlertTitle>Equipe rejeitada</AlertTitle>
                <AlertDescription>{team.rejection_reason || "O monitor não informou o motivo. Procure a organização para saber mais."}</AlertDescription>
            </Alert>
        )
    }

    return (
        <Alert variant="success">
            <BadgeCheck aria-hidden />
            <AlertTitle>Equipe aprovada</AlertTitle>
            <AlertDescription>Sua equipe está no campeonato.</AlertDescription>
        </Alert>
    )
}
