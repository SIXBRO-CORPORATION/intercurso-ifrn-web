"use client"

import { useState } from "react"
import { Info, Shuffle, Trophy } from "lucide-react"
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
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3.5 rounded-[1.125rem] bg-warning-soft px-5 py-4">
        <Info className="size-5 shrink-0 text-warning" aria-hidden />
        <span className="min-w-0 flex-[1_1_16rem] type-body font-bold">
          {bracket.status === "DRAFT" ? "Rascunho: só monitores veem. Pode sortear de novo enquanto nenhum jogo começar." : "Gestão da chave: só monitores veem estas ações."}
        </span>
        <div className="flex flex-wrap gap-2.5">
          <Button type="button" variant="secondary" disabled={!!resortBlock} onClick={() => setDialog("resort")}>
            <Shuffle aria-hidden />
            Sortear de novo
          </Button>
          {drawBlock !== undefined && (
            <Button type="button" disabled={!!drawBlock} onClick={() => setDialog("draw")}>
              <Trophy aria-hidden />
              Sortear mata-mata
            </Button>
          )}
        </div>
      </div>
      {reasons.map((reason) => (
        <p key={reason} className="type-small text-muted-foreground">
          {reason}
        </p>
      ))}
      {dialog === "resort" && (
        <BracketConfirmDialog
          title="Sortear de novo?"
          description="As equipes são sorteadas de novo e as partidas atuais são refeitas. Só é possível enquanto nenhuma partida tiver começado."
          confirmLabel="Sortear de novo"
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
