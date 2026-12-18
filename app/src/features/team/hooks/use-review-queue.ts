"use client"

import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query"
import { approveTeam, getTeam } from "../repositories/team-repository"
import type { TeamStatus } from "../schemas/team-schema"
import { useTeams } from "./use-teams"

/**
 * Fila do monitor: as equipes da temporada (rascunho não chega ao monitor) e, para as que esperam análise, o detalhe,
 * porque a lista não traz doações nem gênero. Uma consulta por equipe enviada; o detalhe fica no cache da análise.
 */
export function useReviewQueue(seasonId: string | undefined) {
    const teams = useTeams({ seasonId }, !!seasonId)
    const submitted = (teams.data ?? []).filter((team) => team.status === "SUBMITTED")
    const details = useQueries({
        queries: submitted.map((team) => ({
            queryKey: ["teams", "detail", team.team_id],
            queryFn: ({ signal }: { signal: AbortSignal }) => getTeam(team.team_id, signal),
        })),
    })
    const count = (status: TeamStatus) => (teams.data ?? []).filter((team) => team.status === status).length
    return {
        teams,
        details: details.flatMap((query) => (query.data ? [query.data] : [])),
        detailsPending: details.some((query) => query.isPending),
        detailsFailed: details.some((query) => query.isError),
        counts: { submitted: count("SUBMITTED"), approved: count("APPROVED"), rejected: count("REJECTED") },
        refetch: () => {
            teams.refetch()
            details.forEach((query) => query.refetch())
        },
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
    const details = useQueries({
        queries: open.map((team) => ({
            queryKey: ["teams", "detail", team.team_id],
            queryFn: ({ signal }: { signal: AbortSignal }) => getTeam(team.team_id, signal),
        })),
    })
    return {
        teams,
        details: details.flatMap((query) => (query.data ? [query.data] : [])),
        pending: teams.isPending || details.some((query) => query.isPending),
        failed: teams.isError || details.some((query) => query.isError),
        refetch: () => {
            teams.refetch()
            details.forEach((query) => query.refetch())
        },
    }
}
