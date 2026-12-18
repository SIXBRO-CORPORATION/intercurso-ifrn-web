"use client"

import { Undo2 } from "lucide-react"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import type { MatchDetail } from "../types/match"
import { eventImpact } from "../utils/event-impact"
import { eventRow } from "../utils/event-row"
import { minuteLabel, tiebreakMode } from "../utils/match-console"
import { finishResult } from "../utils/match-finish"
import { halfName } from "../utils/match-story"

import { HoldButton } from "./hold-button"
import { Kbd } from "./console-parts"


function tally(timeline: MatchDetail["timeline"]) {
  const count = (type: string) => timeline.filter((e) => e.event_type === type).length
  const goals = count("GOAL") + count("POINT")
  const parts = [
    `${goals} ${goals === 1 ? "gol" : "gols"}`,
    `${count("CARD_YELLOW")} ${count("CARD_YELLOW") === 1 ? "amarelo" : "amarelos"}`,
    `${count("EXPULSION")} ${count("EXPULSION") === 1 ? "expulsão" : "expulsões"}`,
  ]
  return parts.join(", ")
}

type FinishProps = { match: MatchDetail; open: boolean; busy: boolean; error?: string | null; onClose: () => void; onFinish: () => void }

/** Encerrar não tem volta: segurar o botão (ou Enter) confirma. */
export function FinishDialog({ match, open, busy, error, onClose, onFinish }: FinishProps) {
  const result = finishResult(match)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent layout="form" closeDisabled={busy}>
        <DialogTitle>Encerrar a partida?</DialogTitle>
        {result && (
          <div className="grid gap-3 rounded-2xl bg-muted p-5">
            <p className="text-lg font-extrabold">
              {result.team1.name} <span className="tabular-nums">{result.score1} x {result.score2}</span> {result.team2.name}
            </p>
            <p className="type-small text-muted-foreground">
              {result.winner ? `${result.winner.name} vence.` : "Sem vencedora definida."} {match.current_period ? `${halfName(match.current_period, match.modality_configuration?.num_periods)}. ` : ""}
              {tally(match.timeline)}.
            </p>
          </div>
        )}
        <DialogDescription>Depois de encerrar, só dá para corrigir lances, não reabrir.</DialogDescription>
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-danger-text">{error}</p>}
        <HoldButton hotkey="Enter" disabled={busy} onComplete={onFinish}>
          Segure para encerrar
        </HoldButton>
        <p className="type-small text-center text-muted-foreground">
          Segure o botão ou <Kbd>Enter</Kbd>
        </p>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Voltar ao jogo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type TieProps = { match: MatchDetail; open: boolean; busy: boolean; error?: string | null; onClose: () => void; onShootout: () => void; onOvertime: () => void }

const TIE_HINTS: Record<string, string> = {
  PENALTIES: "Pênaltis transformam a mesa em duas colunas de cobranças, a mesma grade que a torcida vê.",
  OVERTIME: "Esta modalidade joga prorrogação, quantas vezes for preciso até desempatar.",
  NONE: "Esta modalidade desempata em quadra: volte ao jogo e lance o ponto.",
}

/** Mata-mata empatado: a saída depende da regra de desempate da modalidade. */
export function TieDialog({ match, open, busy, error, onClose, onShootout, onOvertime }: TieProps) {
  const { team1, team2 } = match
  const mode = tiebreakMode(match)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent layout="form" closeDisabled={busy}>
        <DialogTitle>
          Empate em {team1?.score} x {team2?.score}
        </DialogTitle>
        <DialogDescription>Mata-mata precisa de vencedor. Como vai ser decidido?</DialogDescription>
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-danger-text">{error}</p>}
        <p className="type-small text-muted-foreground">{TIE_HINTS[mode]}</p>
        <DialogFooter>
          {mode === "PENALTIES" && (
            <Button type="button" size="lg" disabled={busy} onClick={onShootout}>
              Disputa de pênaltis
            </Button>
          )}
          {mode === "OVERTIME" && (
            <Button type="button" size="lg" disabled={busy} onClick={onOvertime}>
              Ir para a prorrogação
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Voltar ao jogo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type UndoProps = { match: MatchDetail; eventId: string | null; busy: boolean; error?: string | null; onClose: () => void; onConfirm: () => void }

/** Ctrl Z: mostra o que sai e como fica o placar antes de desfazer o último lance. */
export function UndoDialog({ match, eventId, busy, error, onClose, onConfirm }: UndoProps) {
  const impact = eventId ? eventImpact(match, eventId) : null
  const event = impact && impact.kind === "delete" ? impact.event : null
  const row = event ? eventRow(match, event.event_id) : null
  return (
    <Dialog open={!!eventId} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent layout="form" closeDisabled={busy}>
        <DialogTitle>{row ? `Desfazer ${row.noun} ${row.who ? `de ${row.who} ` : ""}aos ${minuteLabel(event!.clock_seconds)}?` : "Desfazer este lance?"}</DialogTitle>
        {impact?.kind === "delete" && impact.scoring && (
          <p className="rounded-2xl bg-muted p-5 text-lg font-extrabold tabular-nums">
            <span className="mr-3 text-sm font-bold text-muted-foreground">{impact.scoring.label}</span>
            {impact.scoring.before.join(" x ")} → {impact.scoring.after.join(" x ")}
          </p>
        )}
        <DialogDescription>Quem seguia o jogo recebeu o aviso; ao abrir a partida, o lance aparece riscado.</DialogDescription>
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-danger-text">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="danger" disabled={busy} onClick={onConfirm}>
            <Undo2 aria-hidden />
            {row ? `Desfazer ${row.noun}` : "Desfazer lance"}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Manter
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
