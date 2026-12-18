"use client"

import { LoaderCircle } from "lucide-react"
import { InlineError } from "@/shared/components/request-states"
import { Avatar } from "@/shared/components/ui/avatar"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import { useApproveMany } from "../hooks/use-review-queue"
import type { TeamDetail } from "../schemas/team-detail-schema"

type Props = { teams: TeamDetail[]; onClose: () => void }

/** "Aprovar 4 equipes?": lista o que será aprovado e quantas pessoas recebem o aviso. */
export function ApproveManyDialog({ teams, onClose }: Props) {
    const approve = useApproveMany()
    const athletes = teams.reduce((sum, team) => sum + team.members.length, 0)
    const failed = approve.data ?? []

    return (
        <Dialog open onOpenChange={(open) => !open && !approve.isPending && onClose()}>
            <DialogContent layout="form">
                <DialogTitle>Aprovar {teams.length} equipes?</DialogTitle>
                <DialogDescription>Todas com o checklist completo.</DialogDescription>
                <ul className="flex flex-col divide-y divide-border rounded-lg bg-muted px-4">
                    {teams.map((team) => (
                        <li key={team.team_id} className="flex min-h-14 items-center gap-3">
                            <Avatar size="sm" name={team.name} src={resolvePhotoSrc(team.photo)} />
                            <span className="min-w-0 flex-1 truncate font-extrabold">{team.name}</span>
                            <span className="type-small shrink-0 font-semibold text-muted-foreground">
                                {team.modality_name} ({team.members.length})
                            </span>
                        </li>
                    ))}
                </ul>
                <p className="type-small text-muted-foreground">{athletes} atletas recebem “Seu time foi aprovado!” e a tela de equipe aprovada.</p>
                {failed.length > 0 && <InlineError>Não foi possível aprovar {failed.length === 1 ? "1 equipe" : `${failed.length} equipes`}. Abra cada uma para ver o motivo.</InlineError>}
                {approve.isError && <InlineError>Não foi possível concluir agora. Tente novamente.</InlineError>}
                <DialogFooter>
                    <Button
                        disabled={approve.isPending}
                        onClick={() => approve.mutate(teams.map((team) => team.team_id), { onSuccess: (result) => result.length === 0 && onClose() })}
                    >
                        {approve.isPending && <LoaderCircle className="animate-spin" aria-hidden />}
                        {approve.isPending ? "Aprovando…" : `Aprovar ${teams.length} equipes`}
                    </Button>
                    <Button variant="secondary" disabled={approve.isPending} onClick={onClose}>
                        Revisar uma por uma
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
