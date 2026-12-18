import { cn } from "@/lib/utils"
import type { Match, MatchTeam } from "../types/match"
import { formatScheduledSlot, isVolleyMatch } from "../utils/match-card"
import { hasShootout, withPenalties } from "../utils/match-penalties"
import { LiveClock } from "./live-clock"

function When({ match, limit }: { match: Match; limit: number | null }) {
  if (match.status === "IN_PROGRESS") {
    const set = (match.team1?.sets_won ?? 0) + (match.team2?.sets_won ?? 0) + 1
    return (
      <>
        <span className="sr-only">Ao vivo </span>
        {isVolleyMatch(match) ? `${set}º set` : <LiveClock seconds={match.clock_seconds} receivedAt={match.received_at} running={match.clock_running} limit={limit} />}
      </>
    )
  }
  if (match.status === "FINISHED") return "Fim"
  const slot = formatScheduledSlot(match.scheduled_date)
  return slot ? <time dateTime={match.scheduled_date ?? undefined}>{slot.time ?? slot.date}</time> : "A definir"
}

type Props = {
  match: Match
  /** Linha apagada abaixo do horário. */
  caption?: string | null
  /** Linha abaixo das equipes. */
  meta?: string
  limit?: number | null
}

/** Linha de partida: horário e legenda à esquerda, equipes e placar à direita. Quem usa decide se ela é link ou tem ação ao lado. */
export function MatchRow({ match, caption, meta, limit = null }: Props) {
  const live = match.status === "IN_PROGRESS"
  const finished = match.status === "FINISHED"
  const shootout = finished && hasShootout(match)
  const { team1, team2 } = match
  const lost = (team: MatchTeam | null) => finished && !!match.winner_id && match.winner_id !== team?.team_id
  const won = (team: MatchTeam | null) => !!team && match.winner_id === team.team_id
  const leads = (team: MatchTeam | null) => live && !!team && team.score > ((team === team1 ? team2 : team1)?.score ?? 0)
  const score = (team: MatchTeam | null) => {
    if (match.status === "SCHEDULED" || !team) return ""
    return withPenalties((finished && isVolleyMatch(match) ? team.sets_won : team.score) ?? 0, team, shootout)
  }

  return (
    <div className="grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className={cn("font-extrabold tabular-nums", live && "text-live", finished && "text-faint")}>
          <When match={match} limit={limit} />
        </span>
        {caption && <span className="truncate text-xs leading-4 font-semibold text-faint">{caption}</span>}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        {[team1, team2].map((team, i) => (
          <div key={i} className={cn("flex min-w-0 justify-between gap-2", lost(team) ? "text-muted-foreground" : "font-semibold")}>
            <span className={cn("truncate", !team && "text-faint")}>
              {team?.name ?? "A definir"}
              {won(team) && <span className="sr-only"> venceu</span>}
            </span>
            <span className={cn("font-extrabold tabular-nums", leads(team) && "text-live")}>{score(team)}</span>
          </div>
        ))}
        {meta && <p className="type-small truncate text-muted-foreground">{meta}</p>}
      </div>
    </div>
  )
}
