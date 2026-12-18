"use client"

import { Flag, Pause, Play } from "lucide-react"
import { Button } from "@/shared/components/ui/button"
import type { MatchDetail } from "../types/match"
import { matchClockLimit } from "../utils/match-card"
import { halfName } from "../utils/match-story"
import { ConsoleCard, Kbd } from "./console-parts"
import { LiveClock } from "./live-clock"

function periodCaption(match: MatchDetail) {
  const total = match.modality_configuration?.num_periods
  const period = match.current_period ?? 1
  const overtime = !!total && period > total
  const minutes = overtime ? match.modality_configuration?.overtime_duration_minutes : match.modality_configuration?.period_duration_minutes
  const current = halfName(period, total)
  return minutes ? `${current}, de ${String(minutes).padStart(2, "0")}:00` : total ? `${current}, de ${total}` : current
}

type Props = {
  match: MatchDetail
  busy: boolean
  /** Fim do tempo vira "Encerrar partida" no último tempo e depois dos pênaltis. */
  finishes: boolean
  onToggleClock: () => void
  onCard: () => void
  onEndPeriod: () => void
}

/** Relógio da partida (grande) com pausa, cartão e fim do tempo. */
export function ConsoleClockBar({ match, busy, finishes, onToggleClock, onCard, onEndPeriod }: Props) {
  const running = match.clock_running
  return (
    <ConsoleCard className="flex flex-wrap items-center gap-x-4 gap-y-4 px-6 py-5 side:flex-nowrap">
      <Button type="button" variant="secondary" size="icon" className="size-16" aria-label={running ? "Pausar" : "Retomar"} disabled={busy} onClick={onToggleClock}>
        {running ? <Pause className="size-6 fill-current" aria-hidden /> : <Play className="size-6 fill-current" aria-hidden />}
      </Button>
      <div className="flex flex-col gap-0.5">
        <p className="text-7xl leading-[4.5rem] font-extrabold tracking-tight tabular-nums" aria-label="Relógio da partida">
          <LiveClock seconds={match.clock_seconds} receivedAt={match.received_at} running={running} limit={matchClockLimit(match)} />
        </p>
        <p className="text-sm font-semibold text-muted-foreground">{periodCaption(match)}</p>
      </div>
      <span className="flex-1" />
      <Button type="button" variant="secondary" size="lg" className="h-14 gap-2.5 px-4.5" onClick={onCard}>
        <span aria-hidden className="h-4 w-3 rounded-xs bg-card-yellow" />
        Cartão <Kbd>C</Kbd>
      </Button>
      <Button type="button" variant="secondary" size="lg" className="h-14 gap-2.5 px-4.5" disabled={busy} onClick={onEndPeriod}>
        <Flag aria-hidden />
        {finishes ? "Encerrar partida" : "Fim do tempo"} <Kbd>F</Kbd>
      </Button>
    </ConsoleCard>
  )
}
