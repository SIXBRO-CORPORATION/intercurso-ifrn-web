"use client"

import { LiveClock, MAX_PAGE_SIZE, formatScheduledSlot, isVolleyMatch, matchTitle, useMatches, useMatchesLive, type Match, type MatchFilters } from "@/features/match"
import { useModalities } from "@/features/modality"
import { useActiveSeason, type Season } from "@/features/season"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { countGameDays, scheduledByTime } from "../utils/home"
import { TeamCrest } from "./team-crest"

const UPCOMING = 3

function Side({ team }: { team: Match["team1"] }) {
  return (
    <span className="flex w-28 min-w-0 flex-col items-center gap-2 text-center">
      <TeamCrest team={team} className="size-14 text-lg" />
      <span className="text-base font-extrabold">{team?.name ?? "A definir"}</span>
    </span>
  )
}

function LiveCard({ match }: { match: Match }) {
  const volley = isVolleyMatch(match)
  const score = (team: Match["team1"]) => team?.score ?? 0
  return (
    <section aria-label="Jogo ao vivo" className="flex flex-col gap-4.5 rounded-[1.625rem] bg-card p-6.5">
      <div className="flex items-center justify-between gap-3">
        <span className="type-small inline-flex items-center gap-2 font-extrabold text-live uppercase">
          <span aria-hidden className="size-2 rounded-full bg-live" />
          <span>
            Ao vivo,{" "}
            {volley ? (
              `${(match.team1?.sets_won ?? 0) + (match.team2?.sets_won ?? 0) + 1}º set`
            ) : (
              <>
                {match.current_period ?? 1}º tempo{" "}
                <LiveClock seconds={match.clock_seconds} receivedAt={match.received_at} running={match.clock_running} minute />
              </>
            )}
          </span>
        </span>
        <span className="type-small text-right text-muted-foreground">{matchTitle(match)}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Side team={match.team1} />
        <span className="text-5xl leading-13 font-extrabold whitespace-nowrap tabular-nums">
          {score(match.team1)} x {score(match.team2)}
        </span>
        <Side team={match.team2} />
      </div>
    </section>
  )
}

function Upcoming({ matches }: { matches: Match[] }) {
  return (
    <ul className="rounded-[1.375rem] bg-card">
      {matches.map((match) => {
        const slot = formatScheduledSlot(match.scheduled_date)
        return (
          <li key={match.match_id} className="flex items-center gap-3.5 border-border px-4.5 py-3.5 not-first:border-t">
            <span className="type-body w-12 font-extrabold tabular-nums">{slot ? (slot.time ?? slot.date) : "--"}</span>
            <span className="flex">
              <TeamCrest team={match.team1} className="size-7 text-[0.625rem]" />
              <TeamCrest team={match.team2} className="-ml-2 size-7 text-[0.625rem]" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="type-body font-extrabold">
                {match.team1?.name ?? "A definir"} x {match.team2?.name ?? "A definir"}
              </span>
              <span className="type-small text-muted-foreground">{matchTitle(match)}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function SeasonNow({ season }: { season: Season }) {
  const base: MatchFilters = { season_id: season.season_id, modality_id: "", status: "", date_from: "", date_to: "", page: 1, size: MAX_PAGE_SIZE }
  const all = useMatches(base)
  const live = useMatches({ ...base, status: "IN_PROGRESS" })
  const modalities = useModalities(season.season_id)
  useMatchesLive(season.season_id)

  if (all.isPending || live.isPending) return <ListSkeleton label="Carregando os jogos…" count={3} />
  if (all.isError) return <ErrorState title="Não foi possível carregar os jogos." onRetry={() => all.refetch()} />

  const current = live.data?.items[0]
  const upcoming = scheduledByTime(all.data.items).slice(0, UPCOMING)
  // Com mais partidas que a página, a contagem de dias ficaria incompleta.
  const days = all.data.total <= all.data.items.length ? countGameDays(all.data.items) : null
  const stats = [
    { value: modalities.data?.length, label: "modalidades" },
    { value: days, label: "dias de jogo" },
  ].filter((stat) => stat.value)

  return (
    <>
      {current && <LiveCard match={current} />}
      {upcoming.length > 0 && <Upcoming matches={upcoming} />}
      {!current && !upcoming.length && <EmptyState title="Nenhum jogo marcado." description="Os jogos aparecem aqui assim que a tabela sair." />}
      <dl className="flex gap-2.5">
        {stats.map(({ value, label }) => (
          <div key={label} className="flex flex-1 flex-col-reverse gap-0.5 rounded-[1.125rem] bg-card p-4">
            <dt className="type-small text-muted-foreground">{label}</dt>
            <dd className="text-[1.625rem] font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

/** Coluna "Agora no Intercurso" da entrada. */
export function HomeNow() {
  const season = useActiveSeason()
  return (
    <aside aria-label="Agora no Intercurso" className="flex flex-col gap-4 lg:w-110 lg:shrink-0">
      <span className="type-overline tracking-[0.1em] text-faint">Agora no Intercurso</span>
      {season.isPending ? (
        <ListSkeleton label="Carregando os jogos…" count={3} />
      ) : season.isError ? (
        <ErrorState title="Não foi possível carregar a temporada." onRetry={() => season.refetch()} />
      ) : season.data ? (
        <SeasonNow season={season.data} />
      ) : (
        <EmptyState title="Nenhum Intercurso rolando agora." description="Os jogos aparecem aqui quando o próximo começar." />
      )}
    </aside>
  )
}
