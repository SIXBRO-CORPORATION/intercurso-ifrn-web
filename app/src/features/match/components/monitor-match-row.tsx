import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { Avatar } from "@/shared/components/ui/avatar"
import type { Match } from "../types/match"
import { formatScheduledSlot, matchTitleWithLocation, teamsLabel } from "../utils/match-card"
import { MatchRow } from "./match-row"

const linkClass = "flex items-center gap-3 px-4 py-3.5 outline-none hover:bg-selected focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:px-5"

/** Linha da lista do monitor. Em andamento e encerradas mostram o placar; agendadas, o horário e os escudos. */
export function MonitorMatchRow({ match, limit = null }: { match: Match; limit?: number | null }) {
  const target = href(match.status === "FINISHED" ? "matchCorrections" : "matchConsole", { id: match.match_id })

  if (match.status !== "SCHEDULED") {
    return (
      <Link href={target} className={linkClass}>
        <div className="min-w-0 flex-1">
          <MatchRow match={match} caption={match.modality_name} meta={match.location ?? undefined} limit={limit} />
        </div>
        <ChevronRight className="size-4.5 shrink-0 text-faint" aria-hidden />
      </Link>
    )
  }

  const slot = formatScheduledSlot(match.scheduled_date)
  return (
    <Link href={target} className={linkClass} aria-label={`${teamsLabel(match)}, ${slot?.time ?? slot?.date ?? "horário a definir"}`}>
      <span className="w-14 shrink-0 text-lg font-extrabold tabular-nums">{slot?.time ?? slot?.date ?? "A definir"}</span>
      <span className="flex shrink-0 -space-x-2" aria-hidden>
        <Avatar size="sm" name={match.team1?.name} src={match.team1?.photo} />
        <Avatar size="sm" name={match.team2?.name} src={match.team2?.photo} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-extrabold">{teamsLabel(match)}</span>
        <span className="type-small truncate text-muted-foreground">{matchTitleWithLocation(match)}</span>
      </span>
      <ChevronRight className="size-4.5 shrink-0 text-faint" aria-hidden />
    </Link>
  )
}
