"use client"

import { useRouter } from "next/navigation"
import { href } from "@/core/routes/route-registry"
import { useActiveSeason } from "@/features/season"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { useTeams } from "../hooks/use-teams"
import { CreateTeamView } from "./create-team-view"

const BACK = { label: "Minhas equipes", href: href("myTeams") }

/** Página `/equipes/nova`: carrega a temporada ativa e as equipes do usuário e monta a criação. */
export function NewTeamView() {
    const router = useRouter()
    const season = useActiveSeason()
    const seasonId = season.data?.season_id
    const teams = useTeams({ seasonId, mine: true }, !!seasonId)

    if (season.isPending || (!!seasonId && teams.isPending)) {
        return <Page title="Nova equipe" back={BACK}><ListSkeleton label="Carregando…" /></Page>
    }
    if (!season.data) {
        return season.isError ? (
            <Page title="Nova equipe" back={BACK}>
                <ErrorState title="Não foi possível carregar a temporada." description="Verifique sua conexão e tente de novo." onRetry={() => season.refetch()} />
            </Page>
        ) : (
            <Page title="Nova equipe" back={BACK}>
                <EmptyState title="Não há temporada ativa." description="Quando as inscrições abrirem, você poderá criar sua equipe." />
            </Page>
        )
    }
    if (teams.isError && !teams.data) {
        return (
            <Page title="Nova equipe" back={BACK}>
                <ErrorState title="Não foi possível carregar suas equipes." description="Verifique sua conexão e tente de novo." onRetry={() => teams.refetch()} />
            </Page>
        )
    }

    return <CreateTeamView season={season.data} myTeams={teams.data ?? []} onClose={() => router.push(href("myTeams"))} />
}
