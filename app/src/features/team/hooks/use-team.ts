"use client"

import { useQuery } from "@tanstack/react-query"
import { getTeam } from "../repositories/team-repository"

export function useTeam(teamId: string) {
    return useQuery({
        queryKey: ["teams", "detail", teamId],
        queryFn: ({ signal }) => getTeam(teamId, signal),
    })
}
