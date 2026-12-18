"use client"

import { useState } from "react"
import Link from "next/link"
import { LockKeyhole } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { useModalities } from "@/features/modality"
import { useActiveSeason, useRegistrationOpen } from "@/features/season"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { Page, pageClass } from "@/shared/components/page"
import { ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Empty, EmptyDescription, EmptyTitle } from "@/shared/components/ui/empty"
import { useTeam } from "../hooks/use-team"
import type { TeamDetail } from "../schemas/team-detail-schema"
import type { TeamAction } from "../utils/team-action"
import { getTeamLoadErrorKind } from "../utils/team-error"
import { getDeletePermission, getInvitePermission, getLeavePermission, isOwner, type TeamViewer } from "../utils/team-permissions"
import { getSubmitPermission } from "../utils/team-submission"
import { buildActivity, getRoomPhase } from "../utils/team-room"
import { TeamActionDialog } from "./team-action-dialog"
import { TeamActivity } from "./team-activity"
import { TeamInvitePanel } from "./team-invite-panel"
import { TeamProgress } from "./team-progress"
import { TeamRoomHeader } from "./team-room-header"
import { TeamMembersList } from "./team-members-list"
import { AdjustPanel, ApprovedPanel, DonationsList, DonationsProgress, SubmissionTimeline, YourDonation } from "./team-review-panels"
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

function TeamDetailContent({ team, viewer }: { team: TeamDetail; viewer: TeamViewer }) {
    const [action, setAction] = useState<TeamAction | null>(null)
    const [submitting, setSubmitting] = useState(false)
    const [now] = useState(() => new Date())
    const season = useActiveSeason()
    const modalities = useModalities()
    const seasonOpen = useRegistrationOpen(season.data)
    // Sem a temporada carregada não dá para afirmar que fechou: o backend valida o envio de qualquer forma.
    const registrationOpen = !season.isSuccess || seasonOpen
    const rule = modalities.data?.find((modality) => modality.modality_id === team.modality_id)
    const phase = getRoomPhase(team, rule)
    const leave = getLeavePermission(team, viewer)
    const remove = getDeletePermission(team, viewer)
    const invite = getInvitePermission(team, viewer)
    const submit = getSubmitPermission(team, viewer, rule, registrationOpen)
    const building = phase === "building" || phase === "closed"
    const registrationEnd = season.data?.registration_end_date

    return (
        <div className={pageClass}>
            <TeamRoomHeader
                team={team}
                phase={phase}
                canInvite={invite.state !== "hidden"}
                submit={submit}
                leave={leave}
                remove={remove}
                onSubmit={() => setSubmitting(true)}
                onLeave={() => setAction({ kind: "leave" })}
                onDelete={() => setAction({ kind: "delete" })}
            />
            <div className="flex flex-wrap items-start gap-6">
                <div className="flex min-w-0 flex-[2_1_32.5rem] flex-col gap-6">
                    {building && rule && <TeamProgress team={team} rule={rule} phase={phase} deadline={registrationEnd} owner={isOwner(team, viewer)} now={now} />}
                    {phase === "submitted" && <DonationsProgress team={team} />}
                    {phase === "adjust" && <AdjustPanel team={team} viewer={viewer} now={now} registrationEnd={registrationEnd} onReopen={() => setAction({ kind: "returnToDraft" })} />}
                    {phase === "approved" && <ApprovedPanel team={team} />}
                    {building || phase === "approved" ? (
                        <TeamMembersList team={team} viewer={viewer} now={now} onAction={setAction} />
                    ) : (
                        <DonationsList team={team} viewer={viewer} now={now} title={phase === "adjust" ? "O time" : "Doações"} />
                    )}
                </div>
                <div className="flex max-w-90 min-w-0 flex-[1_1_18.75rem] flex-col gap-6">
                    {building && invite.state !== "hidden" && team.invite_token && (
                        <TeamInvitePanel key={team.invite_token} team={team} token={team.invite_token} minMembers={rule?.min_members ?? team.members.length} registrationEnd={registrationEnd} />
                    )}
                    {(phase === "submitted" || phase === "adjust") && <SubmissionTimeline team={team} viewer={viewer} onReopen={() => setAction({ kind: "returnToDraft" })} />}
                    {(phase === "submitted" || phase === "adjust") && <YourDonation team={team} viewer={viewer} />}
                    <TeamActivity items={buildActivity(team, viewer.userId, now)} />
                </div>
            </div>
            {submitting && <TeamSubmitDialog team={team} registrationOpen={registrationOpen} onClose={() => setSubmitting(false)} />}
            {action && <TeamActionDialog key={action.kind} teamId={team.team_id} teamName={team.name} action={action} team={team} viewerId={viewer.userId} minMembers={rule?.min_members} onClose={() => setAction(null)} />}
        </div>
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
