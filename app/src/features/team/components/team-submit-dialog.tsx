"use client"

import { BadgeCheck, HandHeart, LoaderCircle, Lock, TriangleAlert } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { useSubmitTeam } from "../hooks/use-team-actions"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { sortMembers } from "../utils/team-detail"
import { parseTeamActionError } from "../utils/team-error"
import { REGISTRATION_CLOSED_REASON, SUBMIT_CONSEQUENCES } from "../utils/team-submission"
import { MemberAvatar } from "./member-avatar"

const ICONS = [Lock, HandHeart, BadgeCheck]
// Quatro rostos e o resto vira "+N": é o que cabe na linha do diálogo.
const SHOWN = 4

type Props = { team: TeamDetail; registrationOpen: boolean; onClose: () => void }

/** "Inscrever a Química?": o que muda ao inscrever. Se as inscrições fecharem com o diálogo aberto, o envio é travado. */
export function TeamSubmitDialog({ team, registrationOpen, onClose }: Props) {
    const submit = useSubmitTeam(team.team_id)
    const members = sortMembers(team)
    const extra = members.length - SHOWN

    return (
        <Dialog open onOpenChange={(open) => !open && !submit.isPending && onClose()}>
            <DialogContent>
                <DialogTitle>Inscrever a {team.name}?</DialogTitle>
                <div className="flex items-center justify-center gap-3">
                    <ul aria-label="Integrantes" className="flex">
                        {members.slice(0, extra > 0 ? SHOWN : members.length).map((member, index) => (
                            <li key={member.user_id} className={index ? "-ml-2" : undefined}>
                                <MemberAvatar teamName={team.name} name={member.name} photo={member.photo} size="default" className="ring-2 ring-popover" />
                            </li>
                        ))}
                        {extra > 0 && (
                            <li aria-hidden className="-ml-2 grid size-10 place-items-center rounded-full bg-muted text-xs font-extrabold ring-2 ring-popover">
                                +{extra}
                            </li>
                        )}
                    </ul>
                </div>
                <DialogDescription>
                    {members.length} {members.length === 1 ? "integrante" : "integrantes"}
                    {team.modality_name ? `, ${team.modality_name}` : ""}
                </DialogDescription>
                <ul className="flex flex-col gap-4">
                    {SUBMIT_CONSEQUENCES.map(({ title, description }, index) => {
                        const Icon = ICONS[index]
                        return (
                            <li key={title} className="flex gap-3.5 text-left">
                                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-md bg-muted">
                                    <Icon className="size-5" />
                                </span>
                                <span className="flex flex-col gap-0.5">
                                    <span className="text-[0.9375rem] font-extrabold">{title}</span>
                                    <span className="type-small text-muted-foreground">{description}</span>
                                </span>
                            </li>
                        )
                    })}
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
                        {submit.isPending ? "Inscrevendo…" : "Inscrever equipe"}
                    </Button>
                    <Button variant="secondary" disabled={submit.isPending} onClick={onClose}>
                        Ainda não
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
