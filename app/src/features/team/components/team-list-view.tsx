"use client"

import { href } from "@/core/routes/route-registry"
import { useModalities } from "@/features/modality"
import { useActiveSeason } from "@/features/season"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Card } from "@/shared/components/ui/card"
import { useTeams } from "../hooks/use-teams"
import { getTeamCountLabel } from "../utils/team-card"
import { TeamRow } from "./team-row"

const LOADING_LABEL = "Carregando times…"

function ModalityTeams({ modalityId, seasonId }: { modalityId: string; seasonId?: string }) {
    const teams = useTeams({ modalityId, seasonId, status: "APPROVED" })

    if (teams.isPending) return <ListSkeleton label={LOADING_LABEL} />
    if (!teams.data) {
        return (
            <ErrorState
                title="Não foi possível carregar os times."
                description="Verifique sua conexão e tente de novo."
                onRetry={() => teams.refetch()}
            />
        )
    }
    if (teams.data.length === 0) {
        return <EmptyState title="Nenhum time aprovado ainda." description="Os times aparecem aqui assim que a organização aprovar." />
    }

    return (
        <Card asChild>
            <ul className="px-6 py-2">
                {teams.data.map((team) => (
                    <TeamRow key={team.team_id} team={team} detail={getTeamCountLabel(team.members_count, team.max_members)} />
                ))}
            </ul>
        </Card>
    )
}

export function TeamListView({ modalityId }: { modalityId: string }) {
    const season = useActiveSeason()
    const seasonId = season.data?.season_id
    const modalities = useModalities(seasonId)
    const name = modalities.data?.find((modality) => modality.modality_id === modalityId)?.name

    return (
        <Page
            title="Times"
            subtitle={name && `${name}, times aprovados`}
            back={{ href: href("modalities"), label: "Modalidades" }}
        >
            {season.isPending ? <ListSkeleton label={LOADING_LABEL} /> : <ModalityTeams modalityId={modalityId} seasonId={seasonId} />}
        </Page>
    )
}
