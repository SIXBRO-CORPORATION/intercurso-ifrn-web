"use client"

import { useState, useSyncExternalStore, type MouseEvent } from "react"
import { addDays } from "date-fns"
import { ArrowRight } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { href } from "@/core/routes/route-registry"
import { useModalities } from "@/features/modality"
import type { Season } from "@/features/season"
import { parseIsoDate, toIsoDate } from "@/lib/iso-date"
import { ErrorState } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Chip } from "@/shared/components/ui/chip"
import { MAX_PAGE_SIZE } from "../constants"
import { useMatches } from "../hooks/use-matches"
import { useMatchesLive } from "../hooks/use-matches-live"
import type { Match, MatchFilters } from "../types/match"
import { clockLimit } from "../utils/match-card"
import { dayTitle, matchDay, mergeLive, slotLabel, weekdayName, weekOf } from "../utils/match-day"
import { parseFilters, toQuery } from "../utils/match-filters"
import { MatchRowsSkeleton } from "./match-list-skeleton"
import { MatchRow } from "./match-row"
import { MatchSummary } from "./match-summary"
import { WeekStrip } from "./week-strip"

// A partir daqui o detalhe aparece ao lado da lista (mesmo corte do `lg:` abaixo).
const SPLIT_QUERY = "(min-width: 64rem)"

function subscribeSplit(onChange: () => void) {
  const media = window.matchMedia(SPLIT_QUERY)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

const useSplitView = () => useSyncExternalStore(subscribeSplit, () => window.matchMedia(SPLIT_QUERY).matches, () => false)

function EmptyDay({ day, filters, onGo }: { day: string; filters: MatchFilters; onGo: (day: string) => void }) {
  const tomorrow = toIsoDate(addDays(parseIsoDate(day)!, 1))
  const upcoming = useMatches({ ...filters, status: "SCHEDULED", date_from: tomorrow, date_to: "", page: 1, size: 1 })
  const next = upcoming.data?.items[0]
  const nextDay = next && matchDay(next)
  const weekday = weekdayName(day)

  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-20 text-center">
      <h2 className="type-h2">Nenhum jogo {/^(sábado|domingo)$/.test(weekday) ? "no" : "na"} {weekday}</h2>
      {next && nextDay && (
        <>
          <p className="text-muted-foreground">O próximo é {slotLabel(next.scheduled_date, new Date())?.toLowerCase()}.</p>
          <Button variant="secondary" className="mt-4" onClick={() => onGo(nextDay)}>
            Ir para {weekdayName(nextDay)} <ArrowRight aria-hidden />
          </Button>
        </>
      )}
      {upcoming.isSuccess && !next && <p className="text-muted-foreground">Não há outros jogos marcados depois deste dia.</p>}
    </div>
  )
}

// A temporada é sempre a ativa; o dia (date_from) e a modalidade vivem na URL.
export function MatchList({ season }: { season: Season }) {
  const router = useRouter()
  const pathname = usePathname()
  const parsed = parseFilters(new URLSearchParams(useSearchParams()))
  const now = new Date()
  const today = toIsoDate(now)
  const day = parseIsoDate(parsed.date_from) ? parsed.date_from : today
  const isToday = day === today
  const week = weekOf(day, now)
  const base: MatchFilters = { season_id: season.season_id, modality_id: "", status: "", date_from: "", date_to: "", page: 1, size: MAX_PAGE_SIZE }

  // shortcut: até 100 partidas por dia e por semana; paginar se uma semana passar disso (só as marcas de "tem jogo" ficam incompletas).
  const dayQuery = useMatches({ ...base, date_from: day, date_to: day })
  const weekQuery = useMatches({ ...base, date_from: week[0], date_to: week[6] })
  const liveQuery = useMatches({ ...base, status: "IN_PROGRESS" })
  const modalities = useModalities(season.season_id)
  const connection = useMatchesLive(season.season_id)
  const split = useSplitView()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  function go(patch: Partial<MatchFilters>) {
    const next = { ...base, date_from: day, modality_id: parsed.modality_id, ...patch }
    const query = toQuery({ ...next, season_id: "", size: parsed.size, date_from: next.date_from === today ? "" : next.date_from }, true).toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const live = liveQuery.data?.items ?? []
  const all = isToday ? mergeLive(dayQuery.data?.items ?? [], live) : (dayQuery.data?.items ?? [])
  const items = all.filter((match) => !parsed.modality_id || match.modality_id === parsed.modality_id)
  const started = items.filter((match) => match.status !== "SCHEDULED")
  const upcoming = items.filter((match) => match.status === "SCHEDULED")
  const selected = items.find((m) => m.match_id === selectedId) ?? items.find((m) => m.status === "IN_PROGRESS") ?? upcoming[0] ?? items[0]
  const busy = weekQuery.data && weekQuery.data.total <= weekQuery.data.items.length ? new Set(weekQuery.data.items.flatMap((m) => matchDay(m) ?? [])) : undefined

  // Em telas largas o clique abre o detalhe ao lado; Ctrl/⌘+clique continua abrindo em outra aba.
  function select(event: MouseEvent, matchId: string) {
    if (!split || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    setSelectedId(matchId)
  }

  const rows = (matches: Match[]) => (
    <ul className="flex flex-col gap-1">
      {matches.map((m) => (
        <li key={m.match_id}>
          <Link
            href={href("match", { id: m.match_id })}
            onClick={(event) => select(event, m.match_id)}
            aria-current={split && m === selected ? "true" : undefined}
            className="block rounded-[0.875rem] p-3 outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset aria-[current=true]:bg-muted"
          >
            <MatchRow match={m} caption={m.modality_name} meta={m.location ?? undefined} limit={clockLimit(modalities.data?.find((x) => x.modality_id === m.modality_id), m.current_period)} />
          </Link>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6 border-b border-border px-5 pt-7 pb-6 rail:px-7 side:px-12 side:pt-10">
        <header className="flex flex-col gap-1.5">
          <h1 className="type-h1">Jogos</h1>
          <p className="text-muted-foreground">{dayTitle(day)}</p>
          {connection === "reconnecting" && <p role="status" className="type-small font-bold text-text-secondary">Reconectando ao vivo…</p>}
        </header>
        <WeekStrip days={week} selected={day} today={today} busy={busy} onSelect={(date_from) => go({ date_from })} />
        <div role="group" aria-label="Modalidade" className="-m-1 flex gap-2 overflow-x-auto [scrollbar-width:none] p-1 side:flex-wrap">
          <Chip selected={!parsed.modality_id} onClick={() => go({ modality_id: "" })}>Todas</Chip>
          {modalities.data?.map((m) => (
            <Chip key={m.modality_id} selected={parsed.modality_id === m.modality_id} onClick={() => go({ modality_id: m.modality_id })}>
              {live.some((match) => match.modality_id === m.modality_id) && <LiveMark />}
              {m.name}
            </Chip>
          ))}
        </div>
      </div>

      {dayQuery.isError && !dayQuery.data ? (
        <ErrorState title="Não foi possível carregar os jogos." onRetry={() => dayQuery.refetch()} />
      ) : dayQuery.isSuccess && !items.length ? (
        <EmptyDay day={day} filters={{ ...base, modality_id: parsed.modality_id }} onGo={(date_from) => go({ date_from })} />
      ) : (
        <div className="flex flex-1">
          <section aria-label="Jogos do dia" className="w-full min-w-0 px-2 pt-5 pb-10 lg:max-w-115 lg:shrink-0 lg:basis-2/5 lg:border-r lg:border-border lg:pr-5 rail:px-4 side:pl-9">
            {dayQuery.isPending ? (
              <MatchRowsSkeleton />
            ) : (
              <>
                {started.length > 0 && rows(started)}
                {isToday && started.length > 0 && upcoming.length > 0 && (
                  <div className="flex items-center gap-3 px-3 py-2">
                    <span className="type-overline tracking-[0.1em] text-live">Agora</span>
                    <span className="h-px flex-1 bg-live-strong" />
                  </div>
                )}
                {upcoming.length > 0 && rows(upcoming)}
              </>
            )}
          </section>
          {split && selected && (
            <section aria-label="Jogo escolhido" className="min-w-0 flex-1 px-8 pt-8 pb-12 side:px-10">
              <MatchSummary key={selected.match_id} id={selected.match_id} />
            </section>
          )}
        </div>
      )}
    </div>
  )
}

function LiveMark() {
  return (
    <>
      <span aria-hidden className="size-1.75 rounded-full bg-live" />
      <span className="sr-only">Ao vivo: </span>
    </>
  )
}
