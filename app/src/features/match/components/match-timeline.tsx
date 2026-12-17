import { cn } from "@/lib/utils"
import type { MatchDetail } from "../types/match"
import { timelineRows } from "../utils/match-timeline"

type Props = { match: MatchDetail; onSelect?: (eventId: string) => void }

const CLICKABLE = "w-full text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"

export function MatchTimeline({ match, onSelect }: Props) {
  const rows = timelineRows(match)
  if (!rows.length) return <p className="px-6 pt-4 pb-8 text-center text-muted-foreground">Nenhum evento ainda.</p>

  return (
    <ol className="px-3 pb-4">
      {rows.map(({ id, correctable, type: { icon: Icon, className }, label, clock, team, player, side }) => {
        const content = side ? (
          <>
            <span className={cn("type-small w-11 shrink-0 font-extrabold text-muted-foreground tabular-nums", side === "away" && "text-right")}>
              {clock}
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-selected">
              <Icon className={cn("size-4", className)} aria-hidden />
            </span>
            <span className="max-w-3/5 shrink-0 truncate font-bold">{player ?? label}</span>
            {player && <span className="type-small min-w-0 truncate font-semibold text-faint">{label}</span>}
            {team && <span className="sr-only"> ({team})</span>}
          </>
        ) : (
          <>
            <span className="flex-1 truncate">{label}</span>
            {clock && <span className="text-foreground tabular-nums">{clock}</span>}
          </>
        )
        const row = cn(
          "flex items-center gap-2.5",
          side ? "min-h-12 rounded-md px-3 py-1.5" : "my-1.5 min-h-9 rounded-full bg-muted px-4 text-xs font-bold",
          side === "away" && "flex-row-reverse",
        )
        return (
          <li key={id}>
            {onSelect && correctable ? (
              <button type="button" onClick={() => onSelect(id)} className={cn(row, CLICKABLE, !side && "hover:bg-selected")}>
                {content}
              </button>
            ) : (
              <div className={row}>{content}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
