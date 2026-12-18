"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useModalities } from "@/features/modality"
import { useActiveSeason, type Season } from "@/features/season"
import { parseIsoDate, toIsoDate } from "@/lib/iso-date"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Chip } from "@/shared/components/ui/chip"
import { MAX_PAGE_SIZE, STATUS_OPTIONS } from "../constants"
import { useMatches } from "../hooks/use-matches"
import { useMatchesLive } from "../hooks/use-matches-live"
import type { MatchFilters } from "../types/match"
import { clockLimit } from "../utils/match-card"
import { dayTitle, matchDay, mergeLive, weekdayName, weekOf } from "../utils/match-day"
import { parseFilters, toQuery } from "../utils/match-filters"
import { groupMonitorDay, matchCountLabel } from "../utils/monitor-day"
import { NextMatchCard } from "./monitor-match-card"
import { MonitorMatchRow } from "./monitor-match-row"
import { WeekStrip } from "./week-strip"

const TITLE = "Hoje"
const sectionLabel = "type-overline tracking-[0.1em] text-faint"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className={sectionLabel}>{title}</h2>
      {children}
    </section>
  )
}

const List = ({ children }: { children: React.ReactNode }) => <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card">{children}</ul>

function MonitorMatchList({ season }: { season: Season }) {
  const router = useRouter()
  const pathname = usePathname()
  const parsed = parseFilters(new URLSearchParams(useSearchParams()))
  const now = new Date()
  const today = toIsoDate(now)
  const day = parseIsoDate(parsed.date_from) ? parsed.date_from : today
  const isToday = day === today
  const week = weekOf(day, now)
  const base: MatchFilters = { season_id: season.season_id, modality_id: "", status: "", date_from: "", date_to: "", page: 1, size: MAX_PAGE_SIZE }

  // shortcut: até 100 partidas por dia e por semana, como na lista pública.
  const dayQuery = useMatches({ ...base, date_from: day, date_to: day })
  const weekQuery = useMatches({ ...base, date_from: week[0], date_to: week[6] })
  const liveQuery = useMatches({ ...base, status: "IN_PROGRESS" })
  const modalities = useModalities(season.season_id)
  const connection = useMatchesLive(season.season_id)

  function go(patch: Partial<MatchFilters>) {
    const next = { ...base, date_from: day, modality_id: parsed.modality_id, status: parsed.status, ...patch }
    const query = toQuery({ ...next, season_id: "", date_to: "", size: parsed.size, date_from: next.date_from === today ? "" : next.date_from }, true).toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const dayItems = isToday ? mergeLive(dayQuery.data?.items ?? [], liveQuery.data?.items ?? []) : (dayQuery.data?.items ?? [])
  const items = dayItems.filter((match) => !parsed.modality_id || match.modality_id === parsed.modality_id)
  const grouped = groupMonitorDay(items, parsed.status)
  const shown = grouped.live.length + (grouped.next ? 1 : 0) + grouped.later.length + grouped.finished.length
  const busy = weekQuery.data && weekQuery.data.total <= weekQuery.data.items.length ? new Set(weekQuery.data.items.flatMap((m) => matchDay(m) ?? [])) : undefined
  const limitOf = (match: (typeof items)[number]) => clockLimit(modalities.data?.find((x) => x.modality_id === match.modality_id), match.current_period)
  const filtered = !!parsed.modality_id || !!parsed.status
  const title = isToday ? TITLE : weekdayName(day)[0].toUpperCase() + weekdayName(day).slice(1)

  return (
    <Page title={title} subtitle={`${dayTitle(day)}. ${matchCountLabel(items.length)}.`}>
      {connection === "reconnecting" && <p role="status" className="type-small font-bold text-text-secondary">Reconectando ao vivo…</p>}
      <div className="flex flex-col gap-4">
        <WeekStrip days={week} selected={day} today={today} busy={busy} onSelect={(date_from) => go({ date_from })} />
        <div role="group" aria-label="Modalidade" className="-m-1 flex gap-2 overflow-x-auto [scrollbar-width:none] p-1 side:flex-wrap">
          <Chip selected={!parsed.modality_id} onClick={() => go({ modality_id: "" })}>Todas</Chip>
          {modalities.data?.map((m) => (
            <Chip key={m.modality_id} selected={parsed.modality_id === m.modality_id} onClick={() => go({ modality_id: m.modality_id })}>{m.name}</Chip>
          ))}
        </div>
        <div role="group" aria-label="Situação" className="-m-1 flex gap-2 overflow-x-auto [scrollbar-width:none] p-1 side:flex-wrap">
          <Chip selected={!parsed.status} onClick={() => go({ status: "" })}>Todas as situações</Chip>
          {STATUS_OPTIONS.map((option) => (
            <Chip key={option.value} selected={parsed.status === option.value} onClick={() => go({ status: option.value })}>{option.label}</Chip>
          ))}
        </div>
      </div>

      {dayQuery.isError && !dayQuery.data ? (
        <ErrorState title="Não foi possível carregar as partidas." description="Verifique sua conexão e tente novamente." onRetry={() => dayQuery.refetch()} />
      ) : dayQuery.isPending ? (
        <ListSkeleton label="Carregando as partidas…" />
      ) : !shown ? (
        <EmptyState
          title={filtered && dayItems.length ? "Nenhuma partida com esses filtros." : `Nenhuma partida ${isToday ? "hoje" : "neste dia"}.`}
          description={filtered ? "Limpe os filtros ou escolha outro dia." : "Escolha outro dia na semana acima."}
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            {grouped.live.length > 0 && (
              <Section title="AO VIVO">
                <List>{grouped.live.map((m) => <li key={m.match_id}><MonitorMatchRow match={m} limit={limitOf(m)} /></li>)}</List>
              </Section>
            )}
            {grouped.next && (
              <Section title="A SEGUIR">
                <NextMatchCard match={grouped.next} now={now} />
              </Section>
            )}
            {grouped.later.length > 0 && (
              <Section title="DEPOIS">
                <List>{grouped.later.map((m) => <li key={m.match_id}><MonitorMatchRow match={m} /></li>)}</List>
              </Section>
            )}
            {grouped.finished.length > 0 && (
              <Section title="ENCERRADAS">
                <List>{grouped.finished.map((m) => <li key={m.match_id}><MonitorMatchRow match={m} /></li>)}</List>
              </Section>
            )}
          </div>
          <aside aria-label="Seu dia" className="flex flex-col gap-5 rounded-3xl bg-card p-6">
            <h2 className="type-title">Seu dia</h2>
            <dl className="grid grid-cols-2 gap-2.5">
              {[
                [items.length, "partidas"],
                [items.filter((m) => m.status === "FINISHED").length, "encerradas"],
              ].map(([value, label]) => (
                <div key={label} className="flex flex-col-reverse gap-0.5 rounded-2xl bg-muted p-3.5">
                  <dt className="type-small text-muted-foreground">{label}</dt>
                  <dd className="text-[1.625rem] leading-8 font-extrabold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="type-small text-faint">A mesa funciona melhor no notebook ligado na tomada, de frente para a quadra.</p>
          </aside>
        </div>
      )}
    </Page>
  )
}

/** Tela `/hoje`: as partidas da temporada ativa para o monitor, por dia, modalidade e situação. */
export function MonitorMatchListView() {
  const season = useActiveSeason()
  if (season.isPending) {
    return (
      <Page title={TITLE}>
        <ListSkeleton label="Carregando as partidas…" />
      </Page>
    )
  }
  if (season.isError) {
    return (
      <Page title={TITLE}>
        <ErrorState title="Não foi possível carregar a temporada." description="Verifique sua conexão e tente novamente." onRetry={() => season.refetch()} />
      </Page>
    )
  }
  if (!season.data) {
    return (
      <Page title={TITLE}>
        <EmptyState title="Nenhuma temporada ativa." description="As partidas aparecem aqui quando o Intercurso começar." />
      </Page>
    )
  }
  return <MonitorMatchList season={season.data} />
}
