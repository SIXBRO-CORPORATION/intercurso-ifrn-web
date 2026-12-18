"use client"

import { useRouter } from "next/navigation"
import { LoaderCircle, TriangleAlert } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogIcon, DialogTitle } from "@/shared/components/ui/dialog"
import { useDeleteTeam, useLeaveTeam, useRegenerateInvite, useRemoveMember, useReturnToDraft, useSetCaptain } from "../hooks/use-team-actions"
import { getActionCopy, leavesTeamPage, type TeamAction } from "../utils/team-action"
import { parseTeamActionError } from "../utils/team-error"

type Props = { teamId: string; teamName: string; action: TeamAction; onClose: () => void }

/** Confirmação de uma ação sobre a equipe; só fecha quando o pedido termina ou o usuário desiste. */
export function TeamActionDialog({ teamId, teamName, action, onClose }: Props) {
    const router = useRouter()
    const setCaptain = useSetCaptain(teamId)
    const removeMember = useRemoveMember(teamId)
    const regenerate = useRegenerateInvite(teamId)
    const returnToDraft = useReturnToDraft(teamId)
    const leave = useLeaveTeam(teamId)
    const remove = useDeleteTeam(teamId)
    const copy = getActionCopy(action, teamName)

    const mutation = { captain: setCaptain, remove: removeMember, regenerate, returnToDraft, leave, delete: remove }[action.kind]
    const run = () => {
        const options = { onSuccess: () => (leavesTeamPage(action) ? router.replace(href("myTeams")) : onClose()) }
        switch (action.kind) {
            case "captain":
                return setCaptain.mutate(action.member.user_id, options)
            case "remove":
                return removeMember.mutate(action.member.user_id, options)
            case "regenerate":
                return regenerate.mutate(undefined, options)
            case "returnToDraft":
                return returnToDraft.mutate(undefined, options)
            case "leave":
                return leave.mutate(undefined, options)
            case "delete":
                return remove.mutate(undefined, options)
        }
    }

    return (
        <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
            <DialogContent>
                <DialogIcon>
                    <TriangleAlert />
                </DialogIcon>
                <DialogTitle>{copy.title}</DialogTitle>
                <DialogDescription>{copy.description}</DialogDescription>
                {mutation.isError && <InlineError>{parseTeamActionError(mutation.error)}</InlineError>}
                <DialogFooter>
                    <Button variant={copy.danger ? "danger" : "default"} disabled={mutation.isPending} onClick={run}>
                        {mutation.isPending && <LoaderCircle className="animate-spin" aria-hidden />}
                        {mutation.isPending ? "Aguarde…" : copy.confirm}
                    </Button>
                    <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>
                        Cancelar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
