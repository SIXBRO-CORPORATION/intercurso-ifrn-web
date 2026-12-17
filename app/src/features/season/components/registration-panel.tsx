"use client"

import { useState } from "react"
import { Alert, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { fieldClass } from "@/shared/components/ui/field-class"
import { toDateTimeLocal } from "@/lib/iso-date"
import { useCloseRegistration, useEditSeasonDates, useReopenRegistration } from "../hooks/use-season-registration"
import type { SeasonDetail } from "../schemas/season-schema"
import { getRegistrationActionBlocks } from "../utils/registration-actions"
import { REASON_MAX_LENGTH, validateEditDates, validateReopenEnd } from "../utils/registration-dates"
import { parseRegistrationError } from "../utils/registration-error"

const labelClass = "type-small font-semibold text-text-secondary"

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="type-small text-danger-text">
      {message}
    </p>
  ) : null
}

function DatesForm({ season }: { season: SeasonDetail }) {
  const block = getRegistrationActionBlocks(season.status).editDates
  const edit = useEditSeasonDates(season.season_id)
  const initial = { start: toDateTimeLocal(season.registration_start_date), end: toDateTimeLocal(season.registration_end_date) }
  const [values, setValues] = useState({ ...initial, reason: "" })
  const [errors, setErrors] = useState<ReturnType<typeof validateEditDates>>({})
  const disabled = edit.isPending || !!block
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
    if (Object.keys(found).length === 0) edit.mutate(input, { onSuccess: () => setValues((all) => ({ ...all, reason: "" })) })
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Datas das inscrições">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="dates-start" className={labelClass}>
            Abertura
          </label>
          <input
            id="dates-start"
            type="datetime-local"
            className={fieldClass}
            value={values.start}
            disabled={disabled || season.status === "REGISTRATION_OPEN"}
            aria-invalid={errors.registration_start_date ? true : undefined}
            aria-describedby="dates-start-error"
            onChange={set("start")}
          />
          <FieldError id="dates-start-error" message={errors.registration_start_date} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="dates-end" className={labelClass}>
            Encerramento
          </label>
          <input
            id="dates-end"
            type="datetime-local"
            className={fieldClass}
            value={values.end}
            disabled={disabled}
            aria-invalid={errors.registration_end_date ? true : undefined}
            aria-describedby="dates-end-error"
            onChange={set("end")}
          />
          <FieldError id="dates-end-error" message={errors.registration_end_date} />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="dates-reason" className={labelClass}>
          Motivo <span className="font-normal text-muted-foreground">(opcional, até {REASON_MAX_LENGTH} caracteres)</span>
        </label>
        <textarea
          id="dates-reason"
          rows={2}
          className={`${fieldClass} h-auto py-2`}
          value={values.reason}
          disabled={disabled}
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby="dates-reason-error"
          onChange={set("reason")}
        />
        <FieldError id="dates-reason-error" message={errors.reason} />
      </div>
      {block && <p className="type-small text-text-secondary">{block}</p>}
      {edit.isError && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>{parseRegistrationError(edit.error)}</AlertTitle>
        </Alert>
      )}
      {edit.isSuccess && (
        <p role="status" className="type-small text-primary-text">
          Datas atualizadas.
        </p>
      )}
      <Button type="submit" size="sm" disabled={disabled}>
        {edit.isPending ? "Salvando…" : "Salvar datas"}
      </Button>
    </form>
  )
}

type ConfirmProps = { season: SeasonDetail; onClose: () => void }

function CloseDialog({ season, onClose }: ConfirmProps) {
  const close = useCloseRegistration(season.season_id)
  return (
    <Dialog open onOpenChange={(open) => !open && !close.isPending && onClose()}>
      <DialogContent>
        <DialogTitle>Encerrar inscrições agora?</DialogTitle>
        <DialogDescription>
          As equipes deixam de poder se inscrever em {season.name}. Você pode reabrir as inscrições depois, informando uma nova data de encerramento.
        </DialogDescription>
        {close.isError && (
          <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger-text">
            {parseRegistrationError(close.error)}
          </p>
        )}
        <DialogFooter>
          <Button variant="secondary" disabled={close.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={close.isPending} onClick={() => close.mutate(undefined, { onSuccess: onClose })}>
            {close.isPending ? "Encerrando…" : "Encerrar inscrições"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ReopenDialog({ season, onClose }: ConfirmProps) {
  const reopen = useReopenRegistration(season.season_id)
  const [endDate, setEndDate] = useState("")
  const problem = validateReopenEnd(season, endDate, new Date())
  return (
    <Dialog open onOpenChange={(open) => !open && !reopen.isPending && onClose()}>
      <DialogContent>
        <DialogTitle>Reabrir inscrições</DialogTitle>
        <DialogDescription>Informe até quando as equipes poderão se inscrever em {season.name}.</DialogDescription>
        <div className="space-y-1.5">
          <label htmlFor="reopen-end" className={labelClass}>
            Novo encerramento
          </label>
          <input id="reopen-end" type="datetime-local" className={fieldClass} value={endDate} disabled={reopen.isPending} onChange={(event) => setEndDate(event.target.value)} />
        </div>
        {endDate !== "" && problem && <p className="type-small text-danger-text">{problem}</p>}
        {reopen.isError && (
          <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger-text">
            {parseRegistrationError(reopen.error)}
          </p>
        )}
        <DialogFooter>
          <Button variant="secondary" disabled={reopen.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={reopen.isPending || !!problem} onClick={() => reopen.mutate(endDate, { onSuccess: onClose })}>
            {reopen.isPending ? "Reabrindo…" : "Reabrir inscrições"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function RegistrationPanel({ season }: { season: SeasonDetail }) {
  const blocks = getRegistrationActionBlocks(season.status)
  const [dialog, setDialog] = useState<"close" | "reopen" | null>(null)
  const close = () => setDialog(null)

  return (
    <Card className="space-y-4 p-4">
      <h3 className="type-h3">Inscrições</h3>
      {/* A chave refaz o formulário quando o backend devolve as datas novas. */}
      <DatesForm key={`${season.registration_start_date}|${season.registration_end_date}`} season={season} />
      <div className="space-y-2 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" size="sm" disabled={!!blocks.closeRegistration} onClick={() => setDialog("close")}>
            Encerrar inscrições
          </Button>
          <Button type="button" variant="secondary" size="sm" disabled={!!blocks.reopenRegistration} onClick={() => setDialog("reopen")}>
            Reabrir inscrições
          </Button>
        </div>
        {[blocks.closeRegistration, blocks.reopenRegistration]
          .flatMap((reason) => (reason ? [reason] : []))
          .filter((reason, index, all) => all.indexOf(reason) === index)
          .map((reason) => (
            <p key={reason} className="type-small text-text-secondary">
              {reason}
            </p>
          ))}
      </div>
      {dialog === "close" && <CloseDialog season={season} onClose={close} />}
      {dialog === "reopen" && <ReopenDialog season={season} onClose={close} />}
    </Card>
  )
}
