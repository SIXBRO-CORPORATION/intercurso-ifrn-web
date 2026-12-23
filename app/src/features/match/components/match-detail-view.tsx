"use client"

import Link from "next/link"
import { ListChecks, MonitorPlay, RotateCw, WifiOff } from "lucide-react"
import type { RealtimeStatus } from "@/core/realtime/types"
import { href } from "@/core/routes/route-registry"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { FollowMatchButton } from "@/features/notifications"
import { useViewMode } from "@/features/shell"
import { useRecordMatchView } from "@/features/retrospective"
import { ShareArtButton } from "@/features/share"
import { cn } from "@/lib/utils"
import { BackLink, pageClass } from "@/shared/components/page"
import { EmptyState, ErrorState, useOnline } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { useMatch } from "../hooks/use-match"
import { useMatchLive } from "../hooks/use-match-live"
import type { MatchDetail, MatchTeam } from "../types/match"
import { resultArt } from "../utils/match-art"
import { formatClock, isVolleyMatch, matchClockLimit, matchTitle, matchTitleWithLocation } from "../utils/match-card"
import { slotLabel } from "../utils/match-day"
import { matchWinnerTeam } from "../utils/match-finish"
import { hasShootout } from "../utils/match-penalties"
import { isPeriodEnded } from "../utils/match-timeline"
import { CourtLines } from "./court-lines"
import { LiveClock } from "./live-clock"
import { MatchProgress, SetsTable } from "./match-progress"
import { MatchRoster } from "./match-roster"
import { MatchStory } from "./match-story"
import { loserIdOf, MatchPreview, officialScore } from "./match-summary"
import { Scoreboard, ScoreText } from "./scoreboard"
import { ShareButton } from "./share-button"

function SetDots({ team, toWin }: { team: MatchTeam; toWin: number }) {
  const won = team.sets_won ?? 0
  return (
    <span role="img" aria-label={`${won} ${won === 1 ? "set vencido" : "sets vencidos"}`} className="flex gap-1.5">
      {Array.from({ length: toWin }, (_, i) => (
        <span key={i} className={cn("size-2.5 rounded-full", i < won ? "bg-foreground" : "border-2 border-border-strong")} />
      ))}
    </span>
  )
}

function shortPeriod({ current_period: period, modality_configuration: config }: MatchDetail) {
  if (!period) return null
  const total = config?.num_periods
  if (total && period > total) return `${period - total}ª PR`
  return `${period}º${total === 2 ? "T" : "P"}`
}

function LiveStatus({ match, connected }: { match: MatchDetail; connected: boolean }) {
  const volley = isVolleyMatch(match)
  const break_ = !volley && isPeriodEnded(match.timeline)
  return (
    <p className={cn("flex items-center gap-2 text-[1.0625rem] leading-5.5 font-extrabold tabular-nums", break_ ? "text-foreground" : connected ? "text-live" : "text-faint")}>
      <span aria-hidden className={cn("size-2 rounded-full", connected ? "bg-live" : "bg-faint")} />
      <span className="sr-only">Ao vivo</span>
      {match.penalty_shootout_active ? (
        "Pênaltis"
      ) : break_ ? (
        "Intervalo"
      ) : volley ? (
        `${match.sets.length + 1}º set`
      ) : (
        <>
          <span>{shortPeriod(match)}</span>
          {/* Sem conexão o relógio para no último dado recebido. */}
          <LiveClock seconds={match.clock_seconds} receivedAt={match.received_at} running={match.clock_running && connected} limit={matchClockLimit(match)} />
          {!match.clock_running && <span className="text-foreground">Parado</span>}
        </>
      )}
    </p>
  )
}

function MatchScoreboard({ match, connection }: { match: MatchDetail; connection: RealtimeStatus }) {
  const volley = isVolleyMatch(match)
  const live = match.status === "IN_PROGRESS"
  const connected = connection === "open" || connection === "connecting"
  const winner = match.status === "FINISHED" ? matchWinnerTeam(match) : null
  const loser = loserIdOf(match)
  const toWin = match.modality_configuration?.sets_to_win
  const title = [matchTitleWithLocation(match), volley && toWin ? `melhor de ${toWin * 2 - 1}` : null, live ? null : slotLabel(match.scheduled_date, new Date())?.toLowerCase()]

  return (
    <section aria-label="Placar" className="relative overflow-hidden rounded-2xl bg-card">
      <CourtLines volley={volley} />
      <div className="relative flex flex-col gap-7 px-5 py-6 md:px-10 md:py-8">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-3 font-semibold text-muted-foreground">
          <p>{title.filter(Boolean).join(", ")}</p>
          {live && <p className="type-small">{connection === "open" ? "Atualizado agora" : connection === "connecting" ? "Conectando" : "Sem atualização ao vivo"}</p>}
          {!live && <p className="type-small rounded-full bg-primary px-3.5 py-1.5 font-extrabold text-primary-foreground">{winner ? `${winner.name} venceu` : "Empate"}</p>}
        </div>
        <Scoreboard size="xl" team1={match.team1} team2={match.team2} loserId={loser} detail={volley && toWin ? (team) => <SetDots team={team} toWin={toWin} /> : undefined}>
          <ScoreText
            score={officialScore(match)}
            muted={loser ? (loser === match.team1?.team_id ? 0 : 1) : undefined}
            label={volley && live ? "Placar do set atual" : "Placar"}
            className={cn(volley && "max-md:text-[2.25rem]", hasShootout(match) && "text-[clamp(2rem,6vw,4.5rem)]")}
          />
          {live ? <LiveStatus match={match} connected={connected} /> : <p className="text-[1.0625rem] font-extrabold">Fim de jogo</p>}
          {connection === "reconnecting" && (
            <p role="status" className="type-small flex h-7 items-center gap-1.5 rounded-full bg-muted px-3 font-bold text-text-secondary">
              <RotateCw className="size-3.5 motion-safe:animate-spin" aria-hidden /> Reconectando
            </p>
          )}
        </Scoreboard>
      </div>
      <div className="relative">{volley ? <SetsTable match={match} /> : <MatchProgress match={match} />}</div>
    </section>
  )
}

function MatchSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">Carregando partida…</span>
      <div aria-hidden className="flex flex-col gap-6">
        <Skeleton className="h-11 w-28 rounded-full" />
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-6 rounded-2xl bg-card px-6 py-14">
          {[0, 1, 2].map((i) =>
            i === 1 ? (
              <Skeleton key={i} className="h-20 w-32 md:w-56" />
            ) : (
              <span key={i} className="flex flex-col items-center gap-3.5">
                <Skeleton className="size-16 rounded-full md:size-24" />
                <Skeleton className="h-5 w-20 md:w-36" />
              </span>
            ),
          )}
        </div>
        <div className="grid gap-5 lg:grid-cols-[1fr_1.7fr_1fr]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-5 rounded-xl bg-card p-6">
              {[0, 1, 2, 3, 4].map((row) => <Skeleton key={row} className="h-4 w-3/4" />)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function MatchDetailView({ id }: { id: string }) {
  const result = useMatch(id)
  const online = useOnline()
  const { user } = useAuth()
  // Admin vendo como aluno não vê os botões de gestão.
  const manage = useViewMode(user?.userId, user?.role) !== "student"
  const match = result.data
  const live = match?.status === "IN_PROGRESS"
  const connection = useMatchLive(id, live)
  useRecordMatchView(id, live)
  const frame = cn(pageClass, "max-w-[83.5rem] gap-6 side:pt-8")

  if (result.isPending) return <div className={frame}><MatchSkeleton /></div>
  if (!match) {
    return (
      <div className={frame}>
        <div><BackLink href={href("matches")} label="Jogos" /></div>
        {result.isError ? (
          <ErrorState title="Não foi possível carregar a partida." onRetry={() => result.refetch()} />
        ) : (
          <EmptyState title="Partida não encontrada." description="Ela pode ter sido removida da tabela." />
        )}
      </div>
    )
  }

  const stopped = live && (!online || connection === "closed")

  return (
    <div className={frame}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BackLink href={href("matches")} label="Jogos" />
          <h1 className="font-semibold text-muted-foreground">
            <span className="sr-only">{match.team1?.name ?? "A definir"} x {match.team2?.name ?? "A definir"}, </span>
            {matchTitle(match)}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {manage && (
            <Button asChild size="sm">
              <Link href={href(match.status === "FINISHED" ? "matchCorrections" : "matchConsole", { id })}>
                {match.status === "FINISHED" ? <ListChecks aria-hidden /> : <MonitorPlay aria-hidden />}
                {match.status === "FINISHED" ? "Corrigir lances" : "Abrir a mesa"}
              </Link>
            </Button>
          )}
          {match.status !== "FINISHED" && (
            <FollowMatchButton
              matchId={id}
              live={live}
              label={`${match.team1?.name ?? "A definir"} x ${match.team2?.name ?? "A definir"}`}
              teams={[match.team1, match.team2].flatMap((team) => (team ? [{ id: team.team_id, name: team.name }] : []))}
            />
          )}
          {match.status === "FINISHED" && <ShareArtButton label="Gerar arte" art={resultArt(match)} link={href("match", { id })} filename="resultado" />}
          <ShareButton match={match} />
        </div>
      </header>

      {stopped && (
        <div role="alert" className="flex flex-wrap items-center gap-3.5 rounded-lg bg-muted py-3 pr-3 pl-5">
          <WifiOff className="size-5.5 text-text-secondary" aria-hidden />
          <p className="flex-1 font-bold">
            {online ? "O ao vivo não conectou." : "Sem conexão."}
            {!isVolleyMatch(match) && ` Os dados são dos ${formatClock(match.clock_seconds)} de jogo.`}
          </p>
          <Button size="sm" onClick={() => window.location.reload()}>
            <RotateCw aria-hidden /> Recarregar
          </Button>
        </div>
      )}

      {match.status === "SCHEDULED" ? (
        <div className="flex flex-col gap-8">
          <MatchPreview match={match} />
        </div>
      ) : (
        <>
          <MatchScoreboard match={match} connection={live && !online ? "closed" : connection} />
          {/* No celular os lances vêm antes dos elencos. */}
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)]">
            <MatchRoster match={match} side="team1" />
            <div className="max-lg:order-first">
              <MatchStory match={match} />
            </div>
            <MatchRoster match={match} side="team2" />
          </div>
        </>
      )}
    </div>
  )
}
