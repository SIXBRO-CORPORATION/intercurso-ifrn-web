"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { approveTeam, confirmMemberDonation, deleteTeam, leaveTeam, rejectTeam, regenerateTeamInvite, removeTeamMember, returnTeamToDraft, setTeamCaptain, submitTeam } from "../repositories/team-repository"

/** Qualquer ação muda a equipe, a lista e a escalação: renova tudo que começa em `["teams"]`. */
function useRefreshTeams() {
    const queryClient = useQueryClient()
    return () => queryClient.invalidateQueries({ queryKey: ["teams"] })
}

export function useSetCaptain(teamId: string) {
    const refresh = useRefreshTeams()
    return useMutation({ mutationFn: (userId: string) => setTeamCaptain(teamId, userId), onSuccess: refresh })
}

export function useRemoveMember(teamId: string) {
    const refresh = useRefreshTeams()
    return useMutation({ mutationFn: (userId: string) => removeTeamMember(teamId, userId), onSuccess: refresh })
}

export function useRegenerateInvite(teamId: string) {
    const refresh = useRefreshTeams()
    return useMutation({ mutationFn: () => regenerateTeamInvite(teamId), onSuccess: refresh })
}

export function useSubmitTeam(teamId: string) {
    const refresh = useRefreshTeams()
    return useMutation({ mutationFn: () => submitTeam(teamId), onSuccess: refresh })
}

export function useReturnToDraft(teamId: string) {
    const refresh = useRefreshTeams()
    return useMutation({ mutationFn: () => returnTeamToDraft(teamId), onSuccess: refresh })
}

export function useConfirmDonation(teamId: string) {
    const refresh = useRefreshTeams()
    return useMutation({ mutationFn: (userId: string) => confirmMemberDonation(teamId, userId), onSuccess: refresh })
}

/**
 * Balcão: a equipe muda a cada confirmação, então o par equipe/integrante vem na chamada. Só o detalhe dela é
 * renovado: invalidar `["teams"]` refaz uma consulta por equipe e trava a fila até todas responderem.
 */
export function useConfirmAnyDonation() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({ teamId, userId }: { teamId: string; userId: string }) => confirmMemberDonation(teamId, userId),
        onSuccess: (_data, { teamId }) => queryClient.invalidateQueries({ queryKey: ["teams", "detail", teamId] }),
    })
}

export function useApproveTeam(teamId: string) {
    const refresh = useRefreshTeams()
    return useMutation({ mutationFn: () => approveTeam(teamId), onSuccess: refresh })
}

export function useRejectTeam(teamId: string) {
    const refresh = useRefreshTeams()
    return useMutation({ mutationFn: (reason: string) => rejectTeam(teamId, reason), onSuccess: refresh })
}

/** Quem sai ou exclui deixa de ver a equipe: o detalhe é descartado e a tela navega para a lista. */
function useEndMembership(teamId: string, action: (teamId: string) => Promise<void>) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: () => action(teamId),
        onSuccess: () => {
            queryClient.removeQueries({ queryKey: ["teams", "detail", teamId] })
            return queryClient.invalidateQueries({ queryKey: ["teams"] })
        },
    })
}

export const useLeaveTeam = (teamId: string) => useEndMembership(teamId, leaveTeam)
export const useDeleteTeam = (teamId: string) => useEndMembership(teamId, deleteTeam)
