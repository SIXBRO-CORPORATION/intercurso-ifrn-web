"use client"

import { useRouter } from "next/navigation"
import { LoaderCircle, TriangleAlert } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogIcon, DialogTitle } from "@/shared/components/ui/dialog"
import { useDeleteTeam, useLeaveTeam, useRegenerateInvite, useRemoveMember, useReturnToDraft, useSetCaptain } from "../hooks/use-team-actions"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { getActionCopy, leavesTeamPage, type TeamAction } from "../utils/team-action"
import { parseTeamActionError } from "../utils/team-error"
import { MemberAvatar } from "./member-avatar"

type Props = {
    teamId: string
    teamName: string
    action: TeamAction
    onClose: () => void
    /** Equipe e quem está vendo: ao sair, a fileira mostra quem fica e quem sai. */
    team?: TeamDetail
    viewerId?: string
    minMembers?: number
}

/** Confirmação de uma ação sobre a equipe; só fecha quando o pedido termina ou o usuário desiste. */
export function TeamActionDialog({ teamId, teamName, action, onClose, team, viewerId, minMembers }: Props) {
    const router = useRouter()
    const setCaptain = useSetCaptain(teamId)
    const removeMember = useRemoveMember(teamId)
    const regenerate = useRegenerateInvite(teamId)
    const returnToDraft = useReturnToDraft(teamId)
    const leave = useLeaveTeam(teamId)
    const remove = useDeleteTeam(teamId)
    const owner = team?.members.find((member) => member.user_id === team.owner_id)
    const copy = getActionCopy(action, teamName, owner)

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
                {action.kind === "leave" && team && (
                    <div className="flex w-full items-center justify-between gap-2 rounded-lg bg-muted px-3.5 py-3">
                        <ul aria-label="Integrantes" className="flex flex-wrap gap-1">
                            {team.members.map((member) => (
                                <li key={member.user_id}>
                                    <MemberAvatar
                                        teamName={team.name}
                                        name={member.name}
                                        photo={member.photo}
                                        size="sm"
                                        className={member.user_id === viewerId ? "size-8.5 bg-transparent text-danger-text ring-2 ring-destructive" : "size-8.5"}
                                    />
                                </li>
                            ))}
                        </ul>
                        <span className="type-small shrink-0 font-semibold text-muted-foreground">
                            {team.members.length}
                            {minMembers ? ` de ${minMembers}` : ""}
                        </span>
                    </div>
                )}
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
