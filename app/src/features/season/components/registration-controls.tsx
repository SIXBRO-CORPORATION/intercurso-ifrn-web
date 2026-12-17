"use client"

import { useState } from "react"
import { CalendarDays, Check, RotateCcw } from "lucide-react"
import { toDateTimeLocal } from "@/lib/iso-date"
import { cn } from "@/lib/utils"
import { FormField, formFieldClass } from "@/shared/components/form-field"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { useCloseRegistration, useEditSeasonDates, useReopenRegistration } from "../hooks/use-season-registration"
import type { SeasonDetail } from "../schemas/season-schema"
import { REASON_MAX_LENGTH, validateEditDates, validateReopenEnd } from "../utils/registration-dates"
import { parseRegistrationError } from "../utils/registration-error"
import { getTeamCounts, shortDateTime } from "../utils/season-overview"

/** Edição das datas dentro do cartão "Datas". Com as inscrições abertas, só o fechamento muda. */
export function DatesForm({ season, onDone }: { season: SeasonDetail; onDone: () => void }) {
  const edit = useEditSeasonDates(season.season_id)
  const initial = { start: toDateTimeLocal(season.registration_start_date), end: toDateTimeLocal(season.registration_end_date) }
  const [values, setValues] = useState({ ...initial, reason: "" })
  const [errors, setErrors] = useState<ReturnType<typeof validateEditDates>>({})
  const pending = edit.isPending
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) => setValues((all) => ({ ...all, [key]: event.target.value }))

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    // Só vai o que mudou: o backend mantém a outra data como está.
    const input = {
      registration_start_date: values.start !== initial.start ? values.start : undefined,
      registration_end_date: values.end !== initial.end ? values.end : undefined,
      reason: values.reason,
    }
    const found = validateEditDates(season, input, new Date())
    setErrors(found)
    if (Object.keys(found).length === 0) edit.mutate(input, { onSuccess: onDone })
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-label="Datas das inscrições">
      {season.status !== "REGISTRATION_OPEN" && (
        <FormField id="dates-start" label="Inscrições abrem" error={errors.registration_start_date}>
          <input
            id="dates-start"
            type="datetime-local"
            className={formFieldClass}
            value={values.start}
            disabled={pending}
            aria-invalid={errors.registration_start_date ? true : undefined}
            aria-describedby="dates-start-error"
            onChange={set("start")}
          />
        </FormField>
      )}
      <FormField id="dates-end" label="Fecham" error={errors.registration_end_date}>
        <input
          id="dates-end"
          type="datetime-local"
          className={formFieldClass}
          value={values.end}
          disabled={pending}
          aria-invalid={errors.registration_end_date ? true : undefined}
          aria-describedby="dates-end-error"
          onChange={set("end")}
        />
      </FormField>
      <FormField id="dates-reason" label="Motivo (opcional)" error={errors.reason} hint={`Até ${REASON_MAX_LENGTH} caracteres.`}>
        <textarea
          id="dates-reason"
          rows={2}
          className={cn(formFieldClass, "h-auto py-3")}
          value={values.reason}
          disabled={pending}
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby="dates-reason-error"
          onChange={set("reason")}
        />
      </FormField>
      {edit.isError && <InlineError>{parseRegistrationError(edit.error)}</InlineError>}
      <div className="flex gap-3 *:flex-1">
        <Button type="button" variant="secondary" disabled={pending} onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando…" : "Salvar datas"}
        </Button>
      </div>
    </form>
  )
}

type DialogProps = { season: SeasonDetail; onClose: () => void }

function Stat({ value, label, warn }: { value: number; label: string; warn?: boolean }) {
  return (
    <div className="flex flex-1 flex-col gap-0.5 rounded-[0.875rem] bg-muted p-3.5">
      <span className={cn("text-[1.75rem] leading-none font-extrabold tabular-nums", warn && "text-warning")}>{value}</span>
      <span className={cn("type-small text-muted-foreground", warn && "text-warning")}>{label}</span>
    </div>
  )
}

export function CloseRegistrationDialog({ season, onClose }: DialogProps) {
  const close = useCloseRegistration(season.season_id)
  const { approved, inReview, drafts } = getTeamCounts(season)
  return (
    <Dialog open onOpenChange={(open) => !open && !close.isPending && onClose()}>
      <DialogContent layout="form" aria-describedby={undefined}>
        <DialogTitle>Fechar as inscrições?</DialogTitle>
        <div className="flex gap-2.5">
          <Stat value={approved} label="aprovadas" />
          <Stat value={inReview} label="em análise" />
          <Stat value={drafts} label="não enviadas" warn={drafts > 0} />
        </div>
        <ul className="flex flex-col gap-3">
          <li className="flex gap-3 type-body text-text-secondary">
            <Check className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <span>{drafts === 1 ? "A equipe em rascunho não poderá mais enviar." : `As ${drafts} equipes em rascunho não poderão mais enviar.`}</span>
          </li>
          <li className="flex gap-3 type-body text-text-secondary">
            <Check className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <span>{inReview === 1 ? "A equipe em análise continua: você ainda pode aprovar." : `As ${inReview} em análise continuam: você ainda pode aprovar.`}</span>
          </li>
        </ul>
        {close.isError && <InlineError>{parseRegistrationError(close.error)}</InlineError>}
        <DialogFooter>
          <Button variant="secondary" disabled={close.isPending} onClick={onClose}>
            Ainda não
          </Button>
          <Button disabled={close.isPending} onClick={() => close.mutate(undefined, { onSuccess: onClose })}>
            {close.isPending ? "Fechando…" : "Fechar inscrições"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ReopenRegistrationDialog({ season, onClose }: DialogProps) {
  const reopen = useReopenRegistration(season.season_id)
  const [endDate, setEndDate] = useState("")
  const problem = validateReopenEnd(season, endDate, new Date())
  const { drafts } = getTeamCounts(season)
  const end = shortDateTime(endDate)
  return (
    <Dialog open onOpenChange={(open) => !open && !reopen.isPending && onClose()}>
      <DialogContent layout="form">
        <DialogTitle>Reabrir inscrições?</DialogTitle>
        <DialogDescription>
          {drafts === 1 ? "A equipe em rascunho volta a poder enviar." : `As ${drafts} equipes em rascunho voltam a poder enviar.`} Chaves em rascunho podem precisar ser refeitas.
        </DialogDescription>
        <FormField id="reopen-end" label="Até quando" required error={endDate !== "" && problem ? problem : undefined}>
          <div className="relative">
            <CalendarDays aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground" />
            <input
              id="reopen-end"
              type="datetime-local"
              className={cn(formFieldClass, "pl-11")}
              value={endDate}
              disabled={reopen.isPending}
              aria-invalid={endDate !== "" && problem ? true : undefined}
              aria-describedby="reopen-end-error"
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        </FormField>
        {end && !problem && (
          <div className="flex flex-col gap-1.5 rounded-[0.875rem] bg-card px-4 py-3.5">
            <span className="type-small text-faint">O aviso para os alunos fica assim:</span>
            <span className="type-body font-bold">Inscrições reabertas até {end}.</span>
          </div>
        )}
        {reopen.isError && <InlineError>{parseRegistrationError(reopen.error)}</InlineError>}
        <DialogFooter>
          <Button variant="secondary" disabled={reopen.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={reopen.isPending || !!problem} onClick={() => reopen.mutate(endDate, { onSuccess: onClose })}>
            <RotateCcw aria-hidden />
            {reopen.isPending ? "Reabrindo…" : "Reabrir inscrições"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
