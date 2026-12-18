"use client"

import { LoaderCircle, Send, TriangleAlert } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogIcon, DialogTitle } from "@/shared/components/ui/dialog"
import { useSubmitTeam } from "../hooks/use-team-actions"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { sortMembers } from "../utils/team-detail"
import { parseTeamActionError } from "../utils/team-error"
import { getMemberBreakdown, REGISTRATION_CLOSED_REASON } from "../utils/team-submission"

type Props = { team: TeamDetail; registrationOpen: boolean; onClose: () => void }

/** Resumo dos integrantes antes de enviar. Se as inscrições fecharem com o diálogo aberto, o envio é travado. */
export function TeamSubmitDialog({ team, registrationOpen, onClose }: Props) {
    const submit = useSubmitTeam(team.team_id)
    const members = sortMembers(team)
    const { male, female } = getMemberBreakdown(team)
    const genders = [male && `${male} ${male === 1 ? "homem" : "homens"}`, female && `${female} ${female === 1 ? "mulher" : "mulheres"}`].filter(Boolean).join(" e ")

    return (
        <Dialog open onOpenChange={(open) => !open && !submit.isPending && onClose()}>
            <DialogContent>
                <DialogIcon>
                    <Send />
                </DialogIcon>
                <DialogTitle>Enviar {team.name} para análise?</DialogTitle>
                <DialogDescription>
                    Confira os {members.length} integrantes{genders ? ` (${genders})` : ""}. Depois do envio o convite é desativado e só o monitor altera a equipe.
                </DialogDescription>
                <ul className="max-h-56 divide-y divide-border overflow-y-auto rounded-lg bg-muted px-4" aria-label="Integrantes da equipe">
                    {members.map((member) => (
                        <li key={member.user_id} className="type-small py-2 font-semibold">
                            {member.name}
                        </li>
                    ))}
                </ul>
                {!registrationOpen && (
                    <Alert variant="warning">
                        <TriangleAlert aria-hidden />
                        <AlertTitle>Inscrições encerradas</AlertTitle>
                        <AlertDescription>{REGISTRATION_CLOSED_REASON}</AlertDescription>
                    </Alert>
                )}
                {submit.isError && <InlineError>{parseTeamActionError(submit.error)}</InlineError>}
                <DialogFooter>
                    <Button disabled={submit.isPending || !registrationOpen} onClick={() => submit.mutate(undefined, { onSuccess: onClose })}>
                        {submit.isPending && <LoaderCircle className="animate-spin" aria-hidden />}
                        {submit.isPending ? "Enviando…" : "Enviar para análise"}
                    </Button>
                    <Button variant="secondary" disabled={submit.isPending} onClick={onClose}>
                        Cancelar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
