"use client"

import { HandHeart, LoaderCircle } from "lucide-react"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogIcon, DialogTitle } from "@/shared/components/ui/dialog"
import { useConfirmDonation } from "../hooks/use-team-actions"
import type { TeamMember } from "../schemas/team-detail-schema"
import { parseTeamActionError } from "../utils/team-error"

type Props = { teamId: string; member: TeamMember; onClose: () => void }

/** Confirma a doação de um integrante depois de o monitor conferir o alimento. */
export function DonationConfirmDialog({ teamId, member, onClose }: Props) {
    const confirm = useConfirmDonation(teamId)
    return (
        <Dialog open onOpenChange={(open) => !open && !confirm.isPending && onClose()}>
            <DialogContent>
                <DialogIcon>
                    <HandHeart />
                </DialogIcon>
                <DialogTitle>Confirmar a doação de {member.name}?</DialogTitle>
                <DialogDescription>Confira o alimento antes: 1 kg de alimento não perecível por atleta.</DialogDescription>
                {confirm.isError && <InlineError>{parseTeamActionError(confirm.error)}</InlineError>}
                <DialogFooter>
                    <Button disabled={confirm.isPending} onClick={() => confirm.mutate(member.user_id, { onSuccess: onClose })}>
                        {confirm.isPending && <LoaderCircle className="animate-spin" aria-hidden />}
                        {confirm.isPending ? "Aguarde…" : "Confirmar doação"}
                    </Button>
                    <Button variant="secondary" disabled={confirm.isPending} onClick={onClose}>
                        Cancelar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
