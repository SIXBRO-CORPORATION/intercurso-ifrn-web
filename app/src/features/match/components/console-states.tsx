"use client"

import Link from "next/link"
import { href } from "@/core/routes/route-registry"
import { cn } from "@/lib/utils"
import { Button } from "@/shared/components/ui/button"
import type { MatchDetail } from "../types/match"
import { setSuggestion } from "../utils/match-sets"
import { kickResults, penaltyKicks, penaltyWinner } from "../utils/match-penalties"
import { formatClock } from "../utils/match-card"
import { halfName } from "../utils/match-story"
import { ConsoleCard, Kbd, SectionLabel } from "./console-parts"
import { SetsTable } from "./match-progress"

type BreakProps = { match: MatchDetail; busy: boolean; onStartPeriod: () => void }

/** Intervalo: placar parado e o botão que começa o próximo tempo. */
export function ConsoleBreak({ match, busy, onStartPeriod }: BreakProps) {
  const { team1, team2 } = match
  // No intervalo o backend já avançou current_period para o que vai começar.
  const number = match.current_period ?? 2
  const total = match.modality_configuration?.num_periods
  const next = halfName(number, total)
  return (
    <ConsoleCard className="flex flex-col items-center gap-5 p-8 text-center">
      <span className="rounded-md bg-warning-soft px-2.5 py-1 text-xs font-extrabold tracking-wider text-warning">INTERVALO</span>
      <p className="text-8xl leading-none font-extrabold tracking-tighter tabular-nums">
        {team1?.score} <span className="text-faint">x</span> {team2?.score}
      </p>
      <p className="text-muted-foreground">
        {team1?.name} e {team2?.name}, {formatClock(match.clock_seconds)} jogados.
      </p>
      <Button type="button" size="lg" disabled={busy} onClick={onStartPeriod} className="h-16 w-full max-w-md rounded-2xl text-lg">
        Começar {next} <Kbd>Espaço</Kbd>
      </Button>
      <p className="type-small max-w-md text-muted-foreground">A torcida vê &quot;Intervalo&quot; desde que você marcou o fim do tempo. O relógio {total && number > total ? "da" : "do"} {next} começa no clique.</p>
    </ConsoleCard>
  )
}

type VolleyProps = { match: MatchDetail; busy: boolean; onEndSet: () => void }

/** Vôlei: tabela de sets, o aviso do set atual e o botão que fecha o set quando já deu. */
export function ConsoleSets({ match, busy, onEndSet }: VolleyProps) {
  const { team1, team2 } = match
  const suggestion = setSuggestion(match)
  const number = match.sets.length + 1
  return (
    <ConsoleCard className="flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <SectionLabel>SETS</SectionLabel>
        <p className="font-extrabold tabular-nums">
          {team1?.name} {team1?.sets_won ?? 0} x {team2?.sets_won ?? 0} {team2?.name}
        </p>
      </div>
      {match.sets.length > 0 && <SetsTable match={match} />}
      <p className={cn("text-sm", suggestion ? "font-bold text-live" : "text-muted-foreground")}>
        {suggestion
          ? `${suggestion.winner.name} fez ${suggestion.winner.score} x ${suggestion.loser.score}: o ${number}º set pode fechar.`
          : `${team1?.score ?? 0} x ${team2?.score ?? 0}: falta diferença de 2. O set continua.`}
      </p>
      <Button type="button" variant="secondary" size="lg" disabled={busy || !suggestion} onClick={onEndSet}>
        Fechar o {number}º set
      </Button>
    </ConsoleCard>
  )
}

type ShootoutProps = {
  match: MatchDetail
  busy: boolean
  onKick: (teamId: string, result: "GOAL" | "MISS") => void
  onEnd: () => void
}

/** Pênaltis: duas colunas de cobranças, com os botões de convertido e perdido de cada time. */
export function ConsoleShootout({ match, busy, onKick, onEnd }: ShootoutProps) {
  const { team1, team2 } = match
  const kicks = penaltyKicks(match)
  const winner = penaltyWinner(match)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-5 rail:flex-row">
        {[team1, team2].map(
          (team) =>
            team && (
              <ConsoleCard key={team.team_id} className="flex min-w-0 flex-1 flex-col gap-4 p-6">
                <h2 className="truncate text-[1.375rem] font-extrabold">{team.name}</h2>
                <p className="text-center text-8xl leading-none font-extrabold tabular-nums">
                  <span className="sr-only">Pênaltis de {team.name}: </span>
                  {team.penalty_score ?? 0}
                </p>
                <ul aria-label={`Cobranças de ${team.name}`} className="flex flex-wrap justify-center gap-2">
                  {kickResults(kicks, team.team_id).map((scored, index) => (
                    <li key={index} className={cn("grid size-9 place-items-center rounded-full text-sm font-extrabold", scored ? "bg-live text-live-foreground" : "bg-danger-soft text-danger-text")}>
                      <span className="sr-only">{index + 1}ª cobrança: </span>
                      {scored ? "✓" : "✗"}
                    </li>
                  ))}
                </ul>
                <div className="grid grid-cols-2 gap-3">
                  <Button type="button" variant="secondary" size="lg" disabled={busy} onClick={() => onKick(team.team_id, "GOAL")}>
                    Convertido
                  </Button>
                  <Button type="button" variant="secondary" size="lg" disabled={busy} onClick={() => onKick(team.team_id, "MISS")}>
                    Perdeu
                  </Button>
                </div>
              </ConsoleCard>
            ),
        )}
      </div>
      <Button type="button" size="lg" disabled={busy || !winner} onClick={onEnd} className="h-14">
        Encerrar a disputa{winner ? `: ${winner.name} vence` : ""}
      </Button>
    </div>
  )
}

type DoneProps = { match: MatchDetail }

/** Partida encerrada: só dá para corrigir lances. */
export function ConsoleDone({ match }: DoneProps) {
  const { team1, team2 } = match
  return (
    <ConsoleCard className="flex flex-col items-center gap-5 p-8 text-center" role="status">
      <h2 className="type-title">Partida encerrada</h2>
      <p className="text-8xl leading-none font-extrabold tracking-tighter tabular-nums">
        {team1?.score} <span className="text-faint">x</span> {team2?.score}
      </p>
      <p className="text-muted-foreground">Depois de encerrar, só dá para corrigir lances, não reabrir.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href={href("matchCorrections", { id: match.match_id })}>Corrigir lances</Link>
        </Button>
        <Button asChild variant="secondary" size="lg">
          <Link href={href("monitorMatches")}>Voltar ao Hoje</Link>
        </Button>
      </div>
    </ConsoleCard>
  )
}

