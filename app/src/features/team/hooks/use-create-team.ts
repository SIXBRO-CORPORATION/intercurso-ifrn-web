"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { markSessionAsAthlete } from "@/core/auth/session-store"
import { createTeam } from "../repositories/team-repository"

export function useCreateTeam() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: createTeam,
        onSuccess: () => {
            markSessionAsAthlete()
            return queryClient.invalidateQueries({ queryKey: ["teams"] })
        },
    })
}
