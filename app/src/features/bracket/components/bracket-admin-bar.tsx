"use client"

import { useState } from "react"
import { Button } from "@/shared/components/ui/button"
import { useDrawKnockoutStage, useResortBracket } from "../hooks/use-brackets"
import type { BracketDetail } from "../schemas/bracket-schema"
import { knockoutDrawBlockReason, resortBlockReason } from "../utils/bracket-actions"
import { parseBracketError } from "../utils/bracket-create"
import { BracketConfirmDialog } from "./bracket-confirm-dialog"

export function BracketAdminBar({ bracket }: { bracket: BracketDetail }) {
  const resort = useResortBracket()
  const draw = useDrawKnockoutStage()
  const [dialog, setDialog] = useState<"resort" | "draw" | null>(null)
  const resortBlock = resortBlockReason(bracket)
  const drawBlock = bracket.format === "GROUP_STAGE_KNOCKOUT" ? knockoutDrawBlockReason(bracket) : undefined
  const reasons = [resortBlock, drawBlock].filter((reason): reason is string => !!reason)

  const close = () => {
    setDialog(null)
    resort.reset()
    draw.reset()
  }

  return (
    <div className="space-y-2 rounded-lg bg-card p-4">
      <p className="type-overline text-muted-foreground">Gestão do chaveamento</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" disabled={!!resortBlock} onClick={() => setDialog("resort")}>
          Re-sortear
        </Button>
        {drawBlock !== undefined && (
          <Button type="button" variant="secondary" size="sm" disabled={!!drawBlock} onClick={() => setDialog("draw")}>
            Sortear mata-mata
          </Button>
        )}
      </div>
      {reasons.map((reason) => (
        <p key={reason} className="type-small text-text-secondary">
          {reason}
        </p>
      ))}
      {dialog === "resort" && (
        <BracketConfirmDialog
          title="Re-sortear o chaveamento?"
          description="As equipes são sorteadas de novo e as partidas atuais são refeitas. Só é possível enquanto nenhuma partida tiver começado."
          confirmLabel="Re-sortear"
          pendingLabel="Sorteando…"
          pending={resort.isPending}
          error={resort.isError ? parseBracketError(resort.error) : null}
          onConfirm={() => resort.mutate(bracket.bracket_id, { onSuccess: close })}
          onClose={close}
        />
      )}
      {dialog === "draw" && (
        <BracketConfirmDialog
          title="Sortear o mata-mata?"
          description="Os classificados de cada grupo são colocados nos confrontos da fase eliminatória."
          confirmLabel="Sortear mata-mata"
          pendingLabel="Sorteando…"
          pending={draw.isPending}
          error={draw.isError ? parseBracketError(draw.error) : null}
          onConfirm={() => draw.mutate(bracket.bracket_id, { onSuccess: close })}
          onClose={close}
        />
      )}
    </div>
  )
}
