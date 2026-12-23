"use client"

import Link from "next/link"
import { ChevronRight, MapPin, Timer } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { EmptyState, ErrorState } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { useMatch } from "../hooks/use-match"
import type { MatchDetail, MatchTeam } from "../types/match"
import { formatScheduledSlot, isVolleyMatch, matchClockLimit, matchTitle } from "../utils/match-card"
import { countdownLabel } from "../utils/match-day"
import { hasShootout, withPenalties } from "../utils/match-penalties"
import { LiveClock } from "./live-clock"
import { MatchLineups } from "./match-roster"
import { Scoreboard, ScoreText } from "./scoreboard"
import { ShareButton } from "./share-button"

function durationLabel({ modality_configuration: config }: MatchDetail) {
  if (config?.sets_to_win) return `Melhor de ${config.sets_to_win * 2 - 1} sets`
  if (!config?.num_periods || !config.period_duration_minutes) return null
  return `${config.num_periods} ${config.num_periods === 2 ? "tempos" : "períodos"} de ${config.period_duration_minutes} min`
}

export const loserIdOf = ({ status, winner_id, team1, team2 }: MatchDetail) =>
  status === "FINISHED" && winner_id ? [team1, team2].find((team) => team && team.team_id !== winner_id)?.team_id : undefined

/** Placar oficial: sets no vôlei encerrado, pontos nos demais, com os pênaltis entre parênteses. */
export function officialScore(match: MatchDetail): [string, string] {
  const sets = match.status === "FINISHED" && isVolleyMatch(match)
  const value = (team: MatchTeam | null) => withPenalties((sets ? team?.sets_won : team?.score) ?? 0, team, hasShootout(match))
  return [value(match.team1), value(match.team2)]
}

/** Cartão do jogo antes de começar (horário) ou resumido (placar), com formato e elencos. */
export function MatchPreview({ match }: { match: MatchDetail }) {
  const scheduled = match.status === "SCHEDULED"
  const slot = formatScheduledSlot(match.scheduled_date)
  const duration = durationLabel(match)
  const loser = loserIdOf(match)

  return (
    <>
      <section aria-label="Placar" className="rounded-xl bg-card px-4 py-8 md:p-8">
        <Scoreboard team1={match.team1} team2={match.team2} loserId={loser}>
          {scheduled ? (
            <>
              <p className="text-[2.25rem] leading-none font-extrabold tracking-[-0.01em] tabular-nums md:text-5xl">{slot?.time ?? slot?.date ?? "A definir"}</p>
              {slot && <p className="type-small font-semibold text-muted-foreground">{countdownLabel(match.scheduled_date, new Date())}</p>}
            </>
          ) : (
            <>
              <ScoreText score={officialScore(match)} muted={loser ? (loser === match.team1?.team_id ? 0 : 1) : undefined} className="text-[2.25rem] md:text-5xl" />
              {match.status === "FINISHED" ? (
                <p className="type-small font-semibold text-muted-foreground">Fim de jogo</p>
              ) : (
                <p className="type-small flex items-center gap-2 font-extrabold text-live tabular-nums">
                  <span className="size-2 rounded-full bg-live" />
                  <span className="sr-only">Ao vivo</span>
                  {isVolleyMatch(match) ? `${match.sets.length + 1}º set` : <LiveClock seconds={match.clock_seconds} receivedAt={match.received_at} running={match.clock_running} limit={matchClockLimit(match)} />}
                </p>
              )}
            </>
          )}
        </Scoreboard>
      </section>
      {scheduled && match.location && (
        <p className="flex w-fit items-center gap-3 rounded-lg bg-card px-4.5 py-3.5 text-text-secondary">
          <MapPin className="size-5 text-muted-foreground" aria-hidden />
          <span className="sr-only">Local: </span>
          {match.location}
        </p>
      )}
      {duration && (
        <p className="flex w-fit items-center gap-3 rounded-lg bg-card px-4.5 py-3.5 text-text-secondary">
          <Timer className="size-5 text-muted-foreground" aria-hidden />
          {duration}
        </p>
      )}
      <MatchLineups match={match} />
    </>
  )
}

export function MatchSummarySkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-8">
      <span className="sr-only">Carregando partida…</span>
      <div aria-hidden className="grid grid-cols-[1fr_auto_1fr] items-center gap-6 rounded-xl bg-card p-8">
        {[0, 1, 2].map((i) =>
          i === 1 ? (
            <Skeleton key={i} className="h-12 w-28" />
          ) : (
            <span key={i} className="flex flex-col items-center gap-3">
              <Skeleton className="size-18 rounded-full" />
              <Skeleton className="h-4 w-24" />
            </span>
          ),
        )}
      </div>
      <div aria-hidden className="grid gap-10 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-5">
            {[0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-4 w-4/5" />)}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Detalhe ao lado da lista de Jogos. */
export function MatchSummary({ id }: { id: string }) {
  const result = useMatch(id)
  if (result.isPending) return <MatchSummarySkeleton />
  if (!result.data) {
    return result.isError ? (
      <ErrorState title="Não foi possível carregar a partida." onRetry={() => result.refetch()} />
    ) : (
      <EmptyState title="Partida não encontrada." />
    )
  }
  const match = result.data

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-small font-semibold text-muted-foreground">{matchTitle(match)}</h2>
        <ShareButton match={match} />
      </div>
      <MatchPreview match={match} />
      {match.status !== "SCHEDULED" && (
        <Button asChild size="lg" className="w-fit">
          <Link href={href("match", { id })}>
            {match.status === "IN_PROGRESS" ? "Acompanhar partida" : "Ver lances"}
            <ChevronRight aria-hidden />
          </Link>
        </Button>
      )}
    </div>
  )
}
