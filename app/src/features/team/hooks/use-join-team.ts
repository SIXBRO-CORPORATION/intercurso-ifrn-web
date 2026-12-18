"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { markSessionAsAthlete } from "@/core/auth/session-store"
import { joinTeam } from "../repositories/team-repository"

export function useJoinTeam(token: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: () => joinTeam(token),
        // Não renova ["team-invite"]: o convite passaria a recusar quem já é membro e a tela de sucesso sumiria.
        onSuccess: () => {
            markSessionAsAthlete()
            return queryClient.invalidateQueries({ queryKey: ["teams"] })
        },
    })
}
