"use client"

import { useState } from "react"
import Link from "next/link"
import { href } from "@/core/routes/route-registry"
import { useActiveSeason } from "@/features/season"
import { formFieldClass, sectionLabelClass } from "@/shared/components/form-field"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs"
import { cn } from "@/lib/utils"
import { useReviewQueue } from "../hooks/use-review-queue"
import { useModalities } from "@/features/modality"
import { shortDeadlineLabel } from "../utils/team-room"
import { getQueueEntry } from "../utils/team-review"
import { ApproveManyDialog } from "./approve-many-dialog"
import { MissingTeams } from "./missing-teams"
import { ReviewQueueRow } from "./review-queue-row"

const TITLE = "Inscrições"
type Tab = "review" | "approved" | "adjust"

function QueueSection({ title, count, action, children }: { title: string; count: number; action?: React.ReactNode; children: React.ReactNode }) {
    return (
        <section aria-label={title} className="flex flex-col gap-2">
            <div className="flex min-h-11 items-center justify-between gap-3">
                <h2 className={sectionLabelClass}>
                    {title} ({count})
                </h2>
                {action}
            </div>
            <ul className="rounded-xl bg-card px-6 py-1">{children}</ul>
        </section>
    )
}

/** Tela `/inscricoes`: a fila de equipes enviadas, separada em prontas para aprovar e travadas. */
export function ReviewQueueView() {
    const season = useActiveSeason()
    const queue = useReviewQueue(season.data?.season_id)
    const modalities = useModalities()
    const [tab, setTab] = useState<Tab>("review")
    const [modalityId, setModalityId] = useState("")
    const [approving, setApproving] = useState(false)

    if (season.isPending || (season.data && queue.pending)) {
        return (
            <Page title={TITLE}>
                <ListSkeleton label="Carregando as inscrições…" />
            </Page>
        )
    }
    if ((season.isError && season.data === undefined) || queue.failed) {
        return (
            <Page title={TITLE}>
                <ErrorState
                    title="Não foi possível carregar as inscrições."
                    description="Verifique sua conexão e tente novamente."
                    onRetry={() => (season.isError ? season.refetch() : queue.refetch())}
                />
            </Page>
        )
    }
    if (!season.data) {
        return (
            <Page title={TITLE}>
                <EmptyState title="Nenhuma temporada ativa" description="As inscrições aparecem aqui quando houver uma temporada." />
            </Page>
        )
    }

    const all = queue.teams.data ?? []
    const inModality = <T extends { modality_id?: string | null }>(team: T) => !modalityId || team.modality_id === modalityId
    const rules = new Map((modalities.data ?? []).map((modality) => [modality.modality_id, modality]))
    const entries = queue.details.filter(inModality).map((team) => ({ team, entry: getQueueEntry(team, rules.get(team.modality_id ?? "")) }))
    const ready = entries.filter(({ entry }) => entry.kind === "ready")
    const blocked = entries.filter(({ entry }) => entry.kind === "blocked")
    const approved = all.filter((team) => team.status === "APPROVED" && inModality(team))
    const adjust = all.filter((team) => team.status === "REJECTED" && inModality(team))
    const sent = queue.counts.submitted + queue.counts.approved + queue.counts.rejected
    const end = shortDeadlineLabel(season.data.registration_end_date)

    return (
        <Page
            title={TITLE}
            actions={
                <Button asChild variant="secondary">
                    <Link href={href("donationDesk")}>Abrir balcão de doações</Link>
                </Button>
            }
            subtitle={`${end ? `Fecham ${end}. ` : ""}${sent} ${sent === 1 ? "equipe enviada" : "equipes enviadas"}.`}
        >
            <MissingTeams count={queue.missing} onRetry={queue.refetch} />
            <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="flex flex-col gap-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <TabsList>
                        <TabsTrigger value="review">Analisar ({queue.counts.submitted})</TabsTrigger>
                        <TabsTrigger value="approved">Aprovadas ({queue.counts.approved})</TabsTrigger>
                        <TabsTrigger value="adjust">Ajuste ({queue.counts.rejected})</TabsTrigger>
                    </TabsList>
                    <label className="flex items-center gap-2">
                        <span className="sr-only">Modalidade</span>
                        <select className={cn(formFieldClass, "h-11 w-auto min-w-52")} value={modalityId} onChange={(event) => setModalityId(event.target.value)}>
                            <option value="">Todas as modalidades</option>
                            {(modalities.data ?? []).map((modality) => (
                                <option key={modality.modality_id} value={modality.modality_id}>
                                    {modality.name}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
                <TabsContent value="review" className="flex flex-col gap-6">
                    {ready.length + blocked.length === 0 ? (
                        <EmptyState
                            title="Nada para analisar"
                            description={`${queue.counts.approved} ${queue.counts.approved === 1 ? "equipe aprovada" : "equipes aprovadas"}.`}
                        />
                    ) : (
                        <>
                            {ready.length > 0 && (
                                <QueueSection
                                    title="Prontas para aprovar"
                                    count={ready.length}
                                    action={<Button onClick={() => setApproving(true)}>Aprovar as {ready.length}</Button>}
                                >
                                    {ready.map(({ team, entry }) => (
                                        <ReviewQueueRow key={team.team_id} team={team} entry={entry} />
                                    ))}
                                </QueueSection>
                            )}
                            {blocked.length > 0 && (
                                <QueueSection title="Travadas" count={blocked.length}>
                                    {blocked.map(({ team, entry }) => (
                                        <ReviewQueueRow key={team.team_id} team={team} entry={entry} />
                                    ))}
                                </QueueSection>
                            )}
                        </>
                    )}
                </TabsContent>
                <TabsContent value="approved">
                    {approved.length === 0 ? (
                        <EmptyState title="Nenhuma equipe aprovada" />
                    ) : (
                        <ul className="rounded-xl bg-card px-6 py-1">
                            {approved.map((team) => (
                                <ReviewQueueRow key={team.team_id} team={team} action="Ver" />
                            ))}
                        </ul>
                    )}
                </TabsContent>
                <TabsContent value="adjust">
                    {adjust.length === 0 ? (
                        <EmptyState title="Nenhuma equipe com ajuste pedido" />
                    ) : (
                        <ul className="rounded-xl bg-card px-6 py-1">
                            {adjust.map((team) => (
                                <ReviewQueueRow key={team.team_id} team={team} action="Ver" />
                            ))}
                        </ul>
                    )}
                </TabsContent>
            </Tabs>
            {approving && <ApproveManyDialog teams={ready.map(({ team }) => team)} onClose={() => setApproving(false)} />}
        </Page>
    )
}
