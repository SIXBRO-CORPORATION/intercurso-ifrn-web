"use client"

import { useState } from "react"
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query"
import { approveTeam, getTeam } from "../repositories/team-repository"
import type { TeamStatus } from "../schemas/team-schema"
import { useTeams } from "./use-teams"

/**
 * Detalhe de cada equipe da lista. Só a primeira carga segura a tela: depois dela, uma equipe nova ou que falhe não
 * tira do ar o que já está lá. `missing` conta as que ficaram sem dado.
 */
function useTeamDetails(teams: ReturnType<typeof useTeams>, ids: string[]) {
    const queries = useQueries({
        queries: ids.map((id) => ({
            queryKey: ["teams", "detail", id],
            queryFn: ({ signal }: { signal: AbortSignal }) => getTeam(id, signal),
        })),
    })
    const [loaded, setLoaded] = useState(false)
    const details = queries.flatMap((query) => (query.data ? [query.data] : []))
    const missing = queries.filter((query) => query.isError && !query.data).length
    const loading = queries.some((query) => query.isPending)
    const nothing = missing > 0 && details.length === 0
    if (!loaded && teams.data && !loading && !nothing) setLoaded(true)
    return {
        details,
        missing,
        pending: teams.isPending || (!loaded && loading),
        failed: (teams.isError && !teams.data) || (!loaded && !loading && nothing),
        refetch: () => {
            teams.refetch()
            queries.forEach((query) => query.refetch())
        },
    }
}

/**
 * Fila do monitor: as equipes da temporada (rascunho não chega ao monitor) e, para as que esperam análise, o detalhe,
 * porque a lista não traz doações nem gênero. Uma consulta por equipe enviada; o detalhe fica no cache da análise.
 */
export function useReviewQueue(seasonId: string | undefined) {
    const teams = useTeams({ seasonId }, !!seasonId)
    const submitted = (teams.data ?? []).filter((team) => team.status === "SUBMITTED")
    const details = useTeamDetails(teams, submitted.map((team) => team.team_id))
    const count = (status: TeamStatus) => (teams.data ?? []).filter((team) => team.status === status).length
    return {
        ...details,
        teams,
        counts: { submitted: count("SUBMITTED"), approved: count("APPROVED"), rejected: count("REJECTED") },
    }
}

/** Aprova uma a uma e devolve as que o backend recusou, para a tela dizer quais ficaram. */
export function useApproveMany() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (teamIds: string[]) => {
            const failed: string[] = []
            for (const id of teamIds) {
                try {
                    await approveTeam(id)
                } catch {
                    failed.push(id)
                }
            }
            return failed
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: ["teams"] }),
    })
}

/** Balcão: o detalhe de cada equipe enviada ou aprovada, de onde saem as doações pendentes. */
export function useDonationDesk(seasonId: string | undefined) {
    const teams = useTeams({ seasonId }, !!seasonId)
    const open = (teams.data ?? []).filter((team) => team.status === "SUBMITTED" || team.status === "APPROVED")
    return useTeamDetails(teams, open.map((team) => team.team_id))
}
