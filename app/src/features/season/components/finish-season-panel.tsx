"use client"

import { useState } from "react"
import { Alert, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { fieldClass } from "@/shared/components/ui/field-class"
import { useFinishSeason } from "../hooks/use-finish-season"
import { usePendingMatches } from "../hooks/use-pending-matches"
import type { SeasonDetail } from "../schemas/season-schema"
import { getFinishBlock, parseFinishSeasonError } from "../utils/finish-season"

function FinishDialog({ season, onClose }: { season: SeasonDetail; onClose: () => void }) {
  const finish = useFinishSeason(season.season_id)
  const [typed, setTyped] = useState("")
  const matches = typed === season.name

  return (
    <Dialog open onOpenChange={(open) => !open && !finish.isPending && onClose()}>
      <DialogContent>
        <DialogTitle>Finalizar {season.name}?</DialogTitle>
        <DialogDescription>
          Esta ação não pode ser desfeita. A temporada é encerrada e os resultados são consolidados.
        </DialogDescription>
        <div className="space-y-1.5">
          <label htmlFor="finish-confirmation" className="type-small font-semibold text-text-secondary">
            Digite <strong className="text-foreground">{season.name}</strong> para confirmar
          </label>
          <input
            id="finish-confirmation"
            className={fieldClass}
            autoComplete="off"
            value={typed}
            disabled={finish.isPending}
            onChange={(event) => setTyped(event.target.value)}
          />
        </div>
        {finish.isError && (
          <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger-text">
            {parseFinishSeasonError(finish.error)}
          </p>
        )}
        <DialogFooter>
          <Button variant="secondary" disabled={finish.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" disabled={!matches || finish.isPending} onClick={() => finish.mutate(typed, { onSuccess: onClose })}>
            {finish.isPending ? "Finalizando…" : "Finalizar temporada"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function FinishSeasonPanel({ season }: { season: SeasonDetail }) {
  const [open, setOpen] = useState(false)
  const pending = usePendingMatches(season.season_id, season.status === "IN_PROGRESS")
  const checking = season.status === "IN_PROGRESS" && pending.isPending
  const block = pending.isError ? "Não foi possível verificar as partidas pendentes." : getFinishBlock(season.status, pending.data ?? 0)

  if (season.status === "FINISHED") {
    return (
      <Alert role="status">
        <AlertTitle>Temporada finalizada.</AlertTitle>
      </Alert>
    )
  }

  return (
    <Card className="space-y-3 border border-destructive/40 p-4">
      <h3 className="type-h3">Finalizar temporada</h3>
      <p className="type-small text-text-secondary">Encerra a temporada e consolida os resultados. Não pode ser desfeito.</p>
      {block && !checking && <p className="type-small text-warning-text">{block}</p>}
      <Button type="button" variant="danger" size="sm" disabled={checking || !!block} onClick={() => setOpen(true)}>
        {checking ? "Verificando partidas…" : "Finalizar temporada"}
      </Button>
      {open && <FinishDialog season={season} onClose={() => setOpen(false)} />}
    </Card>
  )
}
