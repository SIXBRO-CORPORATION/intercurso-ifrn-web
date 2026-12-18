"use client"

import { useState } from "react"
import { LoaderCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { FormField, formFieldClass } from "@/shared/components/form-field"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Chip } from "@/shared/components/ui/chip"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { useRejectTeam } from "../hooks/use-team-actions"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { parseTeamActionError } from "../utils/team-error"
import { getRejectReasonError, REJECT_PRESETS, REJECT_REASON_MAX } from "../utils/team-review"

type Props = { team: TeamDetail; onClose: () => void }

/** "Pedir ajuste": motivos prontos, mensagem livre e a prévia exata do que a equipe vai ler. */
export function RejectTeamDialog({ team, onClose }: Props) {
    const reject = useRejectTeam(team.team_id)
    const [reason, setReason] = useState("")
    const [touched, setTouched] = useState(false)
    const error = touched ? getRejectReasonError(reason) : null
    const text = reason.trim()

    const submit = () => {
        setTouched(true)
        if (getRejectReasonError(reason)) return
        reject.mutate(text, { onSuccess: onClose })
    }

    return (
        <Dialog open onOpenChange={(open) => !open && !reject.isPending && onClose()}>
            <DialogContent layout="form" className="max-w-[36rem]">
                <DialogTitle>Pedir ajuste: {team.name}</DialogTitle>
                <DialogDescription>Comece por um motivo comum ou escreva o seu.</DialogDescription>
                <div role="group" aria-label="Motivos comuns" className="flex flex-wrap gap-2">
                    {REJECT_PRESETS.map((preset) => (
                        <Chip key={preset.label} selected={reason === preset.message} onClick={() => setReason(preset.message)}>
                            {preset.label}
                        </Chip>
                    ))}
                </div>
                <FormField id="reject-reason" label="Mensagem para a equipe" required error={error ?? undefined} hint={`${text.length} de ${REJECT_REASON_MAX} caracteres`}>
                    <textarea
                        id="reject-reason"
                        rows={3}
                        className={cn(formFieldClass, "h-auto min-h-24 resize-none py-3")}
                        value={reason}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? "reject-reason-error" : undefined}
                        disabled={reject.isPending}
                        onChange={(event) => setReason(event.target.value)}
                        onBlur={() => setTouched(true)}
                    />
                </FormField>
                <section aria-label="Prévia" className="flex flex-col gap-2 rounded-lg bg-muted p-4">
                    <span className="text-xs font-extrabold tracking-[0.1em] text-faint uppercase">A equipe vai ver assim</span>
                    <p className="font-extrabold">A organização pediu um ajuste</p>
                    <p className="type-small font-bold text-warning">Precisa de ajuste</p>
                    <p className="type-small text-muted-foreground">{text ? `“${text}”` : "A mensagem aparece aqui."}</p>
                </section>
                {reject.isError && <InlineError>{parseTeamActionError(reject.error)}</InlineError>}
                <DialogFooter>
                    <Button disabled={reject.isPending} onClick={submit}>
                        {reject.isPending && <LoaderCircle className="animate-spin" aria-hidden />}
                        {reject.isPending ? "Enviando…" : "Enviar para a equipe"}
                    </Button>
                    <Button variant="secondary" disabled={reject.isPending} onClick={onClose}>
                        Cancelar
                    </Button>
                </DialogFooter>
                <p className="type-small text-muted-foreground">Os {team.members.length} integrantes recebem o aviso. O responsável ajusta e reenvia.</p>
            </DialogContent>
        </Dialog>
    )
}
