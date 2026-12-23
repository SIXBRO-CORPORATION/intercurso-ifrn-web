"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronRight, Moon } from "lucide-react"
import type { RealtimeStatus } from "@/core/realtime/types"
import { href } from "@/core/routes/route-registry"
import { LiveClock, MAX_PAGE_SIZE, dayTitle, formatScheduledSlot, isVolleyMatch, matchTitleWithLocation, mergeLive, useMatches, useMatchesLive, type Match, type MatchFilters } from "@/features/match"
import { useActiveSeason, type Season } from "@/features/season"
import { cn } from "@/lib/utils"
import { toIsoDate } from "@/lib/iso-date"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { GamesIcon } from "@/features/shell"
import { returnMessage, scheduledByTime, tomorrowOf } from "../utils/home"
import { TeamCrest } from "./team-crest"

const teamName = (team: Match["team1"]) => team?.name ?? "A definir"
/** No vôlei encerrado o placar é o de sets. */
const finalScore = (match: Match, team: Match["team1"]) => (isVolleyMatch(match) ? team?.sets_won : team?.score) ?? 0

function Section({ title, live, action, children }: { title: string; live?: boolean; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-h2 flex items-center gap-2.5">
          {live && <span aria-hidden className="size-2 rounded-full bg-live" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function LiveMatch({ match, connection }: { match: Match; connection: RealtimeStatus }) {
  const set = (match.team1?.sets_won ?? 0) + (match.team2?.sets_won ?? 0) + 1
  const behind = (team: Match["team1"], other: Match["team1"]) => (team?.score ?? 0) < (other?.score ?? 0)
  const name = "text-base leading-6 font-extrabold md:text-[1.375rem] md:leading-7"
  return (
    <Link
      href={href("match", { id: match.match_id })}
      className="flex flex-col gap-6 rounded-xl bg-card p-5 outline-none focus-visible:ring-3 focus-visible:ring-ring md:px-8 md:py-7"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="type-small font-semibold text-muted-foreground">{matchTitleWithLocation(match)}</span>
        <span className="type-small inline-flex items-center gap-1.5 rounded-full bg-live-soft px-2.5 py-1 font-extrabold whitespace-nowrap text-live tabular-nums">
          <span aria-hidden className="size-1.5 rounded-full bg-live" />
          <span className="sr-only">Ao vivo </span>
          {isVolleyMatch(match) ? (
            `${set}º set`
          ) : (
            <span>
              {match.current_period ?? 1}ºT <LiveClock seconds={match.clock_seconds} receivedAt={match.received_at} running={match.clock_running} minute />
            </span>
          )}
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 md:gap-6">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <TeamCrest team={match.team1} className="size-14 text-[1.0625rem]" />
          <span className={name}>{teamName(match.team1)}</span>
        </div>
        <div className="flex items-baseline gap-4 text-5xl leading-none font-extrabold tabular-nums md:text-[4rem]">
          <span className={cn(behind(match.team1, match.team2) && "text-muted-foreground")}>{match.team1?.score ?? 0}</span>
          <span className="text-2xl text-faint md:text-[2rem]">x</span>
          <span className={cn(behind(match.team2, match.team1) && "text-muted-foreground")}>{match.team2?.score ?? 0}</span>
        </div>
        <div className="flex flex-col-reverse items-center justify-end gap-4 text-center sm:flex-row sm:text-right">
          <span className={name}>{teamName(match.team2)}</span>
          <TeamCrest team={match.team2} className="size-14 text-[1.0625rem]" />
        </div>
      </div>
      <div className="type-small flex items-center justify-between gap-3 border-t border-border pt-5">
        <span className="font-semibold text-muted-foreground" role="status">{connection === "reconnecting" ? "Reconectando ao vivo…" : "Atualizado agora"}</span>
        <span className="inline-flex items-center gap-1.5 font-bold text-text-secondary">
          Acompanhar partida
          <ChevronRight className="size-4 text-faint" aria-hidden />
        </span>
      </div>
    </Link>
  )
}

function UpcomingRows({ matches }: { matches: Match[] }) {
  return (
    <ul className="overflow-hidden rounded-lg bg-card">
      {matches.map((match) => {
        const slot = formatScheduledSlot(match.scheduled_date)
        return (
          <li key={match.match_id} className="border-border not-first:border-t">
            <Link
              href={href("match", { id: match.match_id })}
              className="grid grid-cols-[4rem_minmax(0,1fr)_1.5rem] items-center gap-4 px-5 py-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[5rem_minmax(0,1fr)_minmax(0,13.75rem)_1.5rem]"
            >
              <span className="type-h3 tabular-nums">{slot ? (slot.time ?? slot.date) : "--"}</span>
              <span className="flex flex-wrap items-baseline gap-x-2 font-semibold">
                <span className={cn("type-body", !match.team1 && "font-normal text-muted-foreground")}>{teamName(match.team1)}</span>
                <span className="type-small text-faint">x</span>
                <span className={cn("type-body", !match.team2 && "font-normal text-muted-foreground")}>{teamName(match.team2)}</span>
              </span>
              <span className="type-small font-semibold text-muted-foreground max-md:col-start-2 max-md:row-start-2">{matchTitleWithLocation(match)}</span>
              <ChevronRight className="size-5 text-faint max-md:col-start-3 max-md:row-start-1" aria-hidden />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function Results({ matches }: { matches: Match[] }) {
  return (
    <ul className="overflow-hidden rounded-lg bg-card">
      {matches.map((match) => (
        <li key={match.match_id} className="border-border not-first:border-t">
          <Link
            href={href("match", { id: match.match_id })}
            className="flex flex-col gap-2 px-5 py-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="text-xs leading-4 font-semibold text-faint">{matchTitleWithLocation(match)}</span>
            {[match.team1, match.team2].map((team, i) => {
              const lost = !!match.winner_id && match.winner_id !== team?.team_id
              return (
                <span key={i} className={cn("flex items-center gap-2.5", lost && "text-muted-foreground")}>
                  <TeamCrest team={team} className="size-7 text-[0.625rem]" />
                  <span className={cn("type-body flex-1", !lost && "font-semibold")}>{teamName(team)}</span>
                  <span className="type-h3 tabular-nums">{finalScore(match, team)}</span>
                </span>
              )
            })}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Today({ season, today }: { season: Season; today: string }) {
  const tomorrow = tomorrowOf(today)
  const base: MatchFilters = { season_id: season.season_id, modality_id: "", status: "", date_from: "", date_to: "", page: 1, size: MAX_PAGE_SIZE }
  const day = useMatches({ ...base, date_from: today, date_to: today })
  const live = useMatches({ ...base, status: "IN_PROGRESS" })
  const next = useMatches({ ...base, date_from: tomorrow, date_to: tomorrow })
  const later = useMatches({ ...base, status: "SCHEDULED", date_from: tomorrowOf(tomorrow), size: 1 })
  const connection = useMatchesLive(season.season_id)

  if (day.isPending || live.isPending) return <ListSkeleton label="Carregando os jogos…" count={3} />
  if (day.isError) return <ErrorState title="Não foi possível carregar os jogos." onRetry={() => day.refetch()} />

  const matches = mergeLive(day.data.items, live.data?.items ?? [])
  const current = matches.filter((match) => match.status === "IN_PROGRESS")
  const upcoming = scheduledByTime(matches)
  const finished = matches.filter((match) => match.status === "FINISHED")
  const tomorrowMatches = scheduledByTime(next.data?.items ?? [])
  const firstTime = formatScheduledSlot(tomorrowMatches[0]?.scheduled_date ?? null)?.time

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-[2_1_35rem] flex-col gap-10">
        {current.length > 0 && (
          <Section title="Ao vivo" live>
            {current.map((match) => (
              <LiveMatch key={match.match_id} match={match} connection={connection} />
            ))}
          </Section>
        )}
        {upcoming.length > 0 && (
          <Section
            title="Próximos"
            action={
              <Link href={href("matches")} className="type-small inline-flex items-center gap-1 rounded-sm font-bold text-text-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring">
                Ver agenda
                <ChevronRight className="size-4 text-faint" aria-hidden />
              </Link>
            }
          >
            <UpcomingRows matches={upcoming} />
          </Section>
        )}
        {!current.length && !upcoming.length && (
          <EmptyState title={finished.length ? "Os jogos de hoje acabaram." : "Nenhum jogo hoje."} description="Veja a agenda completa para os próximos dias." />
        )}
      </div>
      <div className="flex min-w-0 flex-[1_1_18.75rem] flex-col gap-8">
        {finished.length > 0 && (
          <Section title="Resultados de hoje">
            <Results matches={finished} />
          </Section>
        )}
        {next.isSuccess && (
          <Section title="Amanhã">
            <div className="flex items-start gap-3.5 rounded-lg bg-card p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                {tomorrowMatches.length ? <GamesIcon className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
              </span>
              <div className="flex flex-col gap-1">
                <span className="type-body font-bold">
                  {tomorrowMatches.length ? `${tomorrowMatches.length} ${tomorrowMatches.length === 1 ? "jogo" : "jogos"}` : "Dia de descanso"}
                </span>
                <span className="type-small text-muted-foreground">
                  {tomorrowMatches.length ? (firstTime ? `O primeiro começa às ${firstTime}.` : "Horários a definir.") : returnMessage(later.data?.items[0], today)}
                </span>
              </div>
            </div>
          </Section>
        )}
      </div>
    </div>
  )
}

/** Início do aluno (e do visitante): o dia de hoje no Intercurso. */
export function StudentTodayView() {
  const season = useActiveSeason()
  const today = toIsoDate(new Date())
  // Mesma chave de consulta da lista de hoje, para o subtítulo não buscar duas vezes.
  const day = useMatches(
    { season_id: season.data?.season_id ?? "", modality_id: "", status: "", date_from: today, date_to: today, page: 1, size: MAX_PAGE_SIZE },
    !!season.data,
  )
  const total = day.data?.total

  return (
    <Page
      title="Hoje"
      subtitle={total ? `${dayTitle(today)} (${total} ${total === 1 ? "jogo" : "jogos"})` : dayTitle(today)}
      actions={
        <Button asChild variant="secondary" className="font-bold">
          <Link href={href("matches")}>
            <GamesIcon className="size-4.5" aria-hidden />
            Ver agenda completa
          </Link>
        </Button>
      }
    >
      {season.isPending ? (
        <ListSkeleton label="Carregando os jogos…" count={3} />
      ) : season.isError ? (
        <ErrorState title="Não foi possível carregar a temporada." onRetry={() => season.refetch()} />
      ) : season.data ? (
        <Today season={season.data} today={today} />
      ) : (
        <EmptyState title="Nenhuma temporada ativa." description="Os jogos aparecem aqui quando o Intercurso começar." />
      )}
    </Page>
  )
}
