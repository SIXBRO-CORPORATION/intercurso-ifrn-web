import Link from "next/link"
import { Loader2 } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { cn } from "@/lib/utils"
import { EVENT_TYPES } from "../constants"
import type { MatchDetail } from "../types/match"
import { eventSentence, minuteLabel } from "../utils/match-console"
import { timelineRows } from "../utils/match-timeline"
import { ConsoleCard, SectionLabel } from "./console-parts"

const LIMIT = 5

/** Frase do lance que ainda está sendo enviado (o backend ainda não respondeu). */
export type PendingEvent = { sentence: string }

export function RecentEvents({ match, pending }: { match: MatchDetail; pending: PendingEvent | null }) {
  // O backend manda a linha do tempo em ordem de ocorrência; aqui o mais novo vem primeiro.
  const rows = timelineRows({ ...match, status: "IN_PROGRESS" }).filter((row) => row.type !== EVENT_TYPES.MATCH_STARTED).slice(0, LIMIT)
  const clocks = new Map(match.timeline.map((e) => [e.event_id, e.clock_seconds]))
  const volley = rows.some((row) => row.clock === null)

  return (
    <ConsoleCard className="flex flex-col gap-1.5 rounded-3xl px-5.5 py-5" aria-labelledby="recent-events">
      <div className="flex items-center justify-between">
        <span id="recent-events"><SectionLabel>ÚLTIMOS LANCES</SectionLabel></span>
        <Link href={href("matchCorrections", { id: match.match_id })} className="text-[0.8125rem] font-bold text-text-secondary outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring">
          Ver todos
        </Link>
      </div>
      <ul>
        {pending && (
          <li className="flex min-h-12 items-center gap-3 text-sm font-bold">
            <span className="w-8" />
            <span className="w-4.5" />
            <span className="flex-1">{pending.sentence}</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-warning">
              <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />
              enviando
            </span>
          </li>
        )}
        {rows.length === 0 && !pending && <li className="py-3 text-sm text-muted-foreground">Nenhum lance ainda.</li>}
        {rows.map((row, index) => {
          const Icon = row.type.icon
          const match_ = { eventType: match.timeline.find((e) => e.event_id === row.id)?.event_type ?? "", label: row.label, player: row.player, team: row.team }
          return (
            <li key={row.id} className={cn("flex min-h-12 items-center gap-3", (index > 0 || pending) && "border-t border-border")}>
              <span className="w-8 text-[0.8125rem] font-bold text-muted-foreground tabular-nums">{volley ? "" : minuteLabel(clocks.get(row.id) ?? 0)}</span>
              <Icon className={cn("size-4.5 shrink-0", row.type.className)} aria-hidden />
              <span className="flex-1 text-sm font-bold">{eventSentence(match_)}</span>
            </li>
          )
        })}
      </ul>
    </ConsoleCard>
  )
}
