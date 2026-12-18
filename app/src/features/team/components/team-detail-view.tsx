"use client"

import { useState } from "react"
import Link from "next/link"
import { CalendarClock, DoorOpen, LockKeyhole, Trash2 } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { useModalities } from "@/features/modality"
import { useActiveSeason, useRegistrationOpen } from "@/features/season"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { Page } from "@/shared/components/page"
import { ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Empty, EmptyDescription, EmptyTitle } from "@/shared/components/ui/empty"
import { TEAM_STATUS_LABELS, TEAM_STATUS_VARIANTS } from "../constants"
import { useTeam } from "../hooks/use-team"
import type { TeamDetail } from "../schemas/team-detail-schema"
import type { TeamAction } from "../utils/team-action"
import { nextMatchWhen } from "../utils/team-detail"
import { getTeamLoadErrorKind } from "../utils/team-error"
import { getDeletePermission, getInvitePermission, getLeavePermission, type Permission, type TeamViewer } from "../utils/team-permissions"
import { TeamActionDialog } from "./team-action-dialog"
import { TeamInvitePanel } from "./team-invite-panel"
import { TeamMembersList } from "./team-members-list"
import { TeamSubmissionPanel } from "./team-submission-panel"
import { TeamSubmitDialog } from "./team-submit-dialog"

const BACK = { label: "Minhas equipes", href: href("myTeams") }
const LOADING_LABEL = "Carregando a equipe…"

function NoAccess() {
    return (
        <Empty role="status">
            <span className="mb-2 grid size-16 place-items-center rounded-full bg-muted">
                <LockKeyhole className="size-7" aria-hidden />
            </span>
            <EmptyTitle>Você não tem acesso a essa equipe</EmptyTitle>
            <EmptyDescription>Ela não existe ou você não faz parte dela. Confira o link ou volte para as suas equipes.</EmptyDescription>
            <Button asChild className="mt-4">
                <Link href={href("myTeams")}>Ver minhas equipes</Link>
            </Button>
        </Empty>
    )
}

function NextMatch({ team }: { team: TeamDetail }) {
    if (!team.next_match) return null
    const { match_id, opponent_name, scheduled_date } = team.next_match
    return (
        <section aria-labelledby="team-next-match" className="flex flex-wrap items-center gap-4 rounded-2xl bg-card p-6">
            <span className="grid size-12 place-items-center rounded-full bg-muted">
                <CalendarClock className="size-5" aria-hidden />
            </span>
            <div className="min-w-45 flex-1">
                <h2 id="team-next-match" className="type-overline text-muted-foreground">
                    Próximo jogo
                </h2>
                <p className="type-h3">{opponent_name ? `Contra ${opponent_name}` : "Adversário a definir"}</p>
                <p className="type-small font-semibold text-muted-foreground">{nextMatchWhen(scheduled_date)}</p>
            </div>
            <Button asChild variant="secondary">
                <Link href={href("match", { id: match_id })}>Ver partida</Link>
            </Button>
        </section>
    )
}

type LeaveOrDeleteProps = { permission: Permission; label: string; icon: React.ReactNode; danger?: boolean; reasonId: string; onClick: () => void }

function LeaveOrDelete({ permission, label, icon, danger, reasonId, onClick }: LeaveOrDeleteProps) {
    if (permission.state === "hidden") return null
    const blocked = permission.state === "blocked"
    return (
        <div className="flex flex-col items-start gap-1.5">
            <Button type="button" variant={danger ? "danger-ghost" : "secondary"} disabled={blocked} aria-describedby={blocked ? reasonId : undefined} onClick={onClick}>
                {icon} {label}
            </Button>
            {blocked && (
                <p id={reasonId} className="type-small max-w-96 text-muted-foreground">
                    {permission.reason}
                </p>
            )}
        </div>
    )
}

function TeamDetailContent({ team, viewer }: { team: TeamDetail; viewer: TeamViewer }) {
    const [action, setAction] = useState<TeamAction | null>(null)
    const [submitting, setSubmitting] = useState(false)
    const season = useActiveSeason()
    const modalities = useModalities()
    const seasonOpen = useRegistrationOpen(season.data)
    // Sem a temporada carregada não dá para afirmar que fechou: o backend valida o envio de qualquer forma.
    const registrationOpen = !season.isSuccess || seasonOpen
    const rule = modalities.data?.find((modality) => modality.modality_id === team.modality_id)
    const leave = getLeavePermission(team, viewer)
    const remove = getDeletePermission(team, viewer)
    const invite = getInvitePermission(team, viewer)
    const subtitle = [team.modality_name, team.season_name].filter(Boolean).join(" · ")

    return (
        <Page title={team.name} subtitle={subtitle || undefined} back={BACK} badge={<Badge variant={TEAM_STATUS_VARIANTS[team.status]}>{TEAM_STATUS_LABELS[team.status]}</Badge>}>
            <NextMatch team={team} />
            <TeamSubmissionPanel
                team={team}
                viewer={viewer}
                rule={rule}
                registrationOpen={registrationOpen}
                onSubmit={() => setSubmitting(true)}
                onReturnToDraft={() => setAction({ kind: "returnToDraft" })}
            />
            <div className="flex flex-wrap items-start gap-8">
                <div className="min-w-0 flex-[1_1_30rem]">
                    <TeamMembersList team={team} viewer={viewer} onAction={setAction} />
                </div>
                {invite.state !== "hidden" && (
                    <div className="min-w-0 flex-[0_1_26rem]">
                        <TeamInvitePanel key={team.invite_token} team={team} regenerate={invite} onRegenerate={() => setAction({ kind: "regenerate" })} />
                    </div>
                )}
            </div>
            {(leave.state !== "hidden" || remove.state !== "hidden") && (
                <div className="flex flex-wrap items-start gap-4">
                    <LeaveOrDelete permission={leave} label="Sair da equipe" icon={<DoorOpen aria-hidden />} reasonId="team-leave-reason" onClick={() => setAction({ kind: "leave" })} />
                    <LeaveOrDelete permission={remove} label="Excluir equipe" icon={<Trash2 aria-hidden />} danger reasonId="team-delete-reason" onClick={() => setAction({ kind: "delete" })} />
                </div>
            )}
            {submitting && <TeamSubmitDialog team={team} registrationOpen={registrationOpen} onClose={() => setSubmitting(false)} />}
            {action && <TeamActionDialog key={action.kind} teamId={team.team_id} teamName={team.name} action={action} onClose={() => setAction(null)} />}
        </Page>
    )
}

/** Tela `/equipes/:id`: jogadores, papéis, convite e as ações de gestão conforme o papel e o status. */
export function TeamDetailView({ teamId }: { teamId: string }) {
    const { user } = useAuth()
    const team = useTeam(teamId)
    const viewer: TeamViewer = { userId: user?.userId, role: user?.role }

    if (team.isPending) {
        return (
            <Page title="Equipe" back={BACK}>
                <ListSkeleton label={LOADING_LABEL} />
            </Page>
        )
    }

    if (!team.data) {
        const kind = getTeamLoadErrorKind(team.error)
        return (
            <Page title="Equipe" back={BACK}>
                {kind === "forbidden" || kind === "not_found" ? (
                    <NoAccess />
                ) : (
                    <ErrorState
                        title="Não foi possível carregar a equipe."
                        description={kind === "session" ? "Sua sessão expirou. Entre novamente para continuar." : "Verifique sua conexão e tente de novo."}
                        onRetry={() => team.refetch()}
                    />
                )}
            </Page>
        )
    }

    return <TeamDetailContent team={team.data} viewer={viewer} />
}
