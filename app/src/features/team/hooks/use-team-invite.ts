"use client"

import { useQuery } from "@tanstack/react-query"
import { getTeamInvite } from "../repositories/team-repository"

export function useTeamInvite(token: string) {
    return useQuery({
        queryKey: ["team-invite", token],
        queryFn: ({ signal }) => getTeamInvite(token, signal),
    })
}
