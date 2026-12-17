"use client"

import { useState } from "react"
import { toDateTimeLocal } from "@/lib/iso-date"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { fieldClass } from "@/shared/components/ui/field-class"
import { useDeleteBracketMatch, useUpdateBracketMatch } from "../hooks/use-brackets"
import type { BracketDetail, BracketMatch } from "../schemas/bracket-schema"
import { parseBracketError } from "../utils/bracket-create"
import { bracketTeams, toMatchChange } from "../utils/bracket-matches"
import { BracketConfirmDialog } from "./bracket-confirm-dialog"

const labelClass = "type-small font-semibold text-text-secondary"
const teamsLabel = (match: BracketMatch) => `${match.team1_name ?? "A definir"} x ${match.team2_name ?? "A definir"}`

export function DeleteMatchDialog({ match, onClose }: { match: BracketMatch; onClose: () => void }) {
  const remove = useDeleteBracketMatch()
  return (
    <BracketConfirmDialog
      danger
      title="Excluir partida?"
      description={`${teamsLabel(match)}. A partida é removida do chaveamento e a ação não pode ser desfeita.`}
      confirmLabel="Excluir partida"
      pendingLabel="Excluindo…"
      pending={remove.isPending}
      error={remove.isError ? parseBracketError(remove.error) : null}
      onConfirm={() => remove.mutate(match.match_id, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

export function EditMatchDialog({ bracket, match, onClose }: { bracket: BracketDetail; match: BracketMatch; onClose: () => void }) {
  const update = useUpdateBracketMatch()
  const teams = bracketTeams(bracket)
  const initialDate = toDateTimeLocal(match.scheduled_date)
  const [edit, setEdit] = useState({ team1Id: match.team1_id ?? "", team2Id: match.team2_id ?? "", scheduledDate: initialDate, location: "" })
  const set = (key: keyof typeof edit) => (value: string) => setEdit((current) => ({ ...current, [key]: value }))
  const change = toMatchChange(match, edit, initialDate)
  const sameTeam = !!edit.team1Id && edit.team1Id === edit.team2Id

  const teamSelect = (id: string, label: string, key: "team1Id" | "team2Id") => (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select id={id} className={fieldClass} value={edit[key]} disabled={update.isPending} onChange={(event) => set(key)(event.target.value)}>
        <option value="">A definir</option>
        {teams.map((team) => (
          <option key={team.id} value={team.id}>
            {team.name}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <Dialog open onOpenChange={(open) => !open && !update.isPending && onClose()}>
      <DialogContent layout="form">
        <DialogTitle>Editar partida</DialogTitle>
        <DialogDescription>{teamsLabel(match)}. Só o que você alterar é enviado.</DialogDescription>
        {teamSelect("edit-team1", "Mandante", "team1Id")}
        {teamSelect("edit-team2", "Visitante", "team2Id")}
        <div className="space-y-1.5">
          <label htmlFor="edit-date" className={labelClass}>
            Data e hora
          </label>
          <input id="edit-date" type="datetime-local" className={fieldClass} value={edit.scheduledDate} disabled={update.isPending} onChange={(event) => set("scheduledDate")(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="edit-location" className={labelClass}>
            Local <span className="font-normal text-muted-foreground">(em branco mantém o atual)</span>
          </label>
          <input id="edit-location" className={fieldClass} value={edit.location} disabled={update.isPending} onChange={(event) => set("location")(event.target.value)} />
        </div>
        {sameTeam && (
          <p role="alert" className="type-small text-danger-text">
            Escolha equipes diferentes para os dois lados.
          </p>
        )}
        {update.isError && (
          <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger-text">
            {parseBracketError(update.error)}
          </p>
        )}
        <DialogFooter>
          <Button variant="secondary" disabled={update.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={update.isPending || !change || sameTeam} onClick={() => change && update.mutate({ matchId: match.match_id, ...change }, { onSuccess: onClose })}>
            {update.isPending ? "Salvando…" : "Salvar partida"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
