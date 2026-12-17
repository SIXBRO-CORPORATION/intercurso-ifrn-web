"use client"

import { useQuery } from "@tanstack/react-query"
import { listTeams, type TeamFilters } from "../repositories/team-repository"

export function useTeams({ modalityId, seasonId, status, mine }: TeamFilters, enabled = true) {
    return useQuery({
        queryKey: ["teams", { modalityId, seasonId, status, mine }],
        queryFn: ({ signal }) => listTeams({ modalityId, seasonId, status, mine }, signal),
        enabled,
    })
}
