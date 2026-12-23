import Link from "next/link"
import { MonitorPlay } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { Avatar } from "@/shared/components/ui/avatar"
import { Button } from "@/shared/components/ui/button"
import type { Match } from "../types/match"
import { formatScheduledSlot, matchTitleWithLocation } from "../utils/match-card"
import { countdownLabel } from "../utils/match-day"

/** A próxima partida do dia, em destaque, com o caminho direto para ela. */
export function NextMatchCard({ match, now }: { match: Match; now: Date }) {
  const slot = formatScheduledSlot(match.scheduled_date)
  const countdown = countdownLabel(match.scheduled_date, now)
  const teams = [match.team1, match.team2]

  return (
    <article className="flex flex-col gap-6 rounded-3xl bg-card p-5 inset-ring-[1.5px] inset-ring-foreground sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="type-small font-bold text-muted-foreground">{matchTitleWithLocation(match)}</p>
        {countdown && <p className="font-extrabold">{countdown}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        {teams.map((team, index) => (
          <div key={index} className={index === 0 ? "order-1 flex min-w-0 flex-1 basis-40 items-center gap-3.5" : "order-3 flex min-w-0 flex-1 basis-40 items-center justify-end gap-3.5"}>
            {index === 0 && <Avatar size="lg" name={team?.name} src={team?.photo} />}
            <span className="type-h2 min-w-0 truncate">{team?.name ?? "A definir"}</span>
            {index === 1 && <Avatar size="lg" name={team?.name} src={team?.photo} />}
          </div>
        ))}
        <span className="order-2 text-4xl font-extrabold tabular-nums max-sm:w-full max-sm:text-center">{slot?.time ?? slot?.date ?? "A definir"}</span>
      </div>
      <Button asChild size="lg" className="self-start max-sm:w-full">
        <Link href={href("matchConsole", { id: match.match_id })}>
          <MonitorPlay aria-hidden />
          Abrir a mesa
        </Link>
      </Button>
    </article>
  )
}
