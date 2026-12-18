"use client"

import { useState } from "react"
import { Check, TriangleAlert } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { useModalities } from "@/features/modality"
import { Page } from "@/shared/components/page"
import { sectionLabelClass } from "@/shared/components/form-field"
import { ErrorState, InlineError, ListSkeleton } from "@/shared/components/request-states"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/lib/utils"
import { TEAM_STATUS_LABELS, TEAM_STATUS_VARIANTS } from "../constants"
import { useApproveTeam } from "../hooks/use-team-actions"
import { useTeam } from "../hooks/use-team"
import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"
import type { TeamAction } from "../utils/team-action"
import { sortMembers } from "../utils/team-detail"
import { getTeamLoadErrorKind, parseTeamActionError } from "../utils/team-error"
import { getApproveBlockReason, getChecklist } from "../utils/team-review"
import { activityTimeLabel, shortDayLabel } from "../utils/team-room"
import { DonationConfirmDialog } from "./donation-confirm-dialog"
import { MemberAvatar } from "./member-avatar"
import { RejectTeamDialog } from "./reject-team-dialog"
import { TeamActionDialog } from "./team-action-dialog"

const BACK = { label: "Inscrições", href: href("registrations") }
const GENDER_LABELS: Record<string, string> = { MALE: "Masculino", FEMALE: "Feminino" }

function DonationCell({ member, canAct, onConfirm }: { member: TeamMember; canAct: boolean; onConfirm: () => void }) {
    if (member.has_donated) {
        const who = member.donation_confirmed_by
        const when = activityTimeLabel(member.donation_confirmed_at, new Date())
        return (
            <span className="flex flex-col">
                <span className="inline-flex items-center gap-1.5 font-bold text-live">
                    <Check className="size-4" aria-hidden />
                    Doou
                </span>
                {(who || when) && (
                    <span className="type-small text-muted-foreground">
                        Confirmada{who ? ` por ${who}` : ""}
                        {when ? `, ${when}` : ""}
                    </span>
                )}
            </span>
        )
    }
    return (
        <span className="flex items-center gap-3">
            <Badge variant="warning">Pendente</Badge>
            {canAct && (
                <Button size="sm" variant="secondary" aria-label={`Confirmar doação, ${member.name}`} onClick={onConfirm}>
                    Confirmar doação
                </Button>
            )}
        </span>
    )
}

function ReviewContent({ team }: { team: TeamDetail }) {
    const modalities = useModalities()
    const approve = useApproveTeam(team.team_id)
    const [rejecting, setRejecting] = useState(false)
    const [donor, setDonor] = useState<TeamMember | null>(null)
    const [action, setAction] = useState<TeamAction | null>(null)
    const rule = modalities.data?.find((modality) => modality.modality_id === team.modality_id)
    const checklist = getChecklist(team, rule)
    const blockReason = getApproveBlockReason(team, rule)
    const reviewing = team.status === "SUBMITTED"
    const owner = team.members.find((member) => member.user_id === team.owner_id)
    const sent = shortDayLabel(team.submitted_at)
    const subtitle = [team.modality_name, sent ? `Enviada ${sent}${owner ? `, por ${owner.name}` : ""}` : null].filter(Boolean).join(". ")

    return (
        <Page
            title={team.name}
            badge={<Badge variant={TEAM_STATUS_VARIANTS[team.status]}>{team.status === "SUBMITTED" ? "Enviada" : TEAM_STATUS_LABELS[team.status]}</Badge>}
            subtitle={subtitle}
            back={BACK}
            backAbove
        >
            <div className="flex flex-wrap items-start gap-6">
                <section aria-label="Integrantes" className="min-w-0 flex-[2_1_30rem] rounded-xl bg-card px-6 py-3">
                    <table className="w-full text-left">
                        <thead>
                            <tr className={cn(sectionLabelClass, "border-b border-border")}>
                                <th scope="col" className="py-3 pr-4 font-extrabold">Integrante</th>
                                <th scope="col" className="px-4 py-3 font-extrabold">Gênero</th>
                                <th scope="col" className="px-4 py-3 font-extrabold">Doação</th>
                                <th scope="col" className="py-3 pl-4"><span className="sr-only">Ações</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortMembers(team).map((member) => (
                                <tr key={member.user_id} className="border-t border-border first:border-t-0">
                                    <th scope="row" className="py-3 pr-4 font-normal">
                                        <span className="flex items-center gap-3">
                                            <MemberAvatar teamName={team.name} name={member.name} photo={member.photo} size="default" />
                                            <span className="flex flex-col">
                                                <span className="font-extrabold">{member.name}</span>
                                                {member.user_id === team.owner_id && <span className="type-small text-muted-foreground">Responsável</span>}
                                            </span>
                                        </span>
                                    </th>
                                    <td className="px-4 py-3 text-muted-foreground">{GENDER_LABELS[member.gender?.toUpperCase() ?? ""] ?? "Não informado"}</td>
                                    <td className="px-4 py-3">
                                        <DonationCell member={member} canAct={team.status !== "DRAFT"} onConfirm={() => setDonor(member)} />
                                    </td>
                                    <td className="py-3 pl-4 text-right">
                                        <Button size="sm" variant="secondary" aria-label={`Remover, ${member.name}`} onClick={() => setAction({ kind: "remove", member })}>
                                            Remover
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
                <aside aria-label="Checklist da aprovação" className="flex max-w-90 min-w-0 flex-[1_1_18.75rem] flex-col gap-4 rounded-xl bg-card p-6">
                    <h2 className={sectionLabelClass}>Checklist da aprovação</h2>
                    <ul className="flex flex-col gap-3">
                        {checklist.map((item) => (
                            <li key={item.key} className="flex items-center gap-3">
                                <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full", item.ok ? "bg-live text-live-foreground" : "bg-warning-soft text-warning")}>
                                    {item.ok ? <Check className="size-4" /> : <span className="font-extrabold">!</span>}
                                </span>
                                <span className="flex-1 font-bold">{item.label}</span>
                                <span className={cn("type-small font-bold", item.ok ? "text-muted-foreground" : "text-warning")}>
                                    {item.value}
                                    <span className="sr-only">{item.ok ? ", ok" : ", pendente"}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                    {reviewing && blockReason && <p className="type-small text-muted-foreground">{blockReason}</p>}
                    {reviewing ? (
                        <>
                            <p className="type-small text-muted-foreground">Aprovar libera quando o checklist fechar.</p>
                            {approve.isError && <InlineError>{parseTeamActionError(approve.error)}</InlineError>}
                            <div className="flex flex-wrap gap-3">
                                <Button variant="secondary" className="flex-1" onClick={() => setRejecting(true)}>
                                    Pedir ajuste
                                </Button>
                                <Button className="flex-1" disabled={!!blockReason || approve.isPending} onClick={() => approve.mutate()}>
                                    {approve.isPending ? "Aprovando…" : "Aprovar"}
                                </Button>
                            </div>
                        </>
                    ) : (
                        <Alert variant="warning">
                            <TriangleAlert aria-hidden />
                            <AlertTitle>Equipe {TEAM_STATUS_LABELS[team.status].toLowerCase()}</AlertTitle>
                            <AlertDescription>
                                {team.status === "REJECTED" && team.rejection_reason
                                    ? `Ajuste pedido: “${team.rejection_reason}”`
                                    : "Só equipes em análise podem ser aprovadas ou receber pedido de ajuste."}
                            </AlertDescription>
                        </Alert>
                    )}
                </aside>
            </div>
            {rejecting && <RejectTeamDialog team={team} onClose={() => setRejecting(false)} />}
            {donor && <DonationConfirmDialog teamId={team.team_id} member={donor} onClose={() => setDonor(null)} />}
            {action && <TeamActionDialog key={action.kind} teamId={team.team_id} teamName={team.name} action={action} team={team} minMembers={rule?.min_members} onClose={() => setAction(null)} />}
        </Page>
    )
}

/** Tela `/inscricoes/:id`: tabela de integrantes, checklist e as decisões do monitor sobre a equipe. */
export function TeamReviewView({ teamId }: { teamId: string }) {
    const team = useTeam(teamId)
    if (team.isPending) {
        return (
            <Page title="Analisar equipe" back={BACK} backAbove>
                <ListSkeleton label="Carregando a equipe…" />
            </Page>
        )
    }
    if (!team.data) {
        const kind = getTeamLoadErrorKind(team.error)
        const gone = kind === "forbidden" || kind === "not_found"
        return (
            <Page title="Analisar equipe" back={BACK} backAbove>
                <ErrorState
                    title={gone ? "Equipe não encontrada." : "Não foi possível carregar a equipe."}
                    description={gone ? "Ela não existe ou ainda está em rascunho." : "Verifique sua conexão e tente de novo."}
                    onRetry={gone ? undefined : () => team.refetch()}
                />
            </Page>
        )
    }
    return <ReviewContent team={team.data} />
}
