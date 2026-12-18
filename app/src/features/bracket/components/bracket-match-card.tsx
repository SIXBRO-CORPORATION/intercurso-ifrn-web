"use client"

import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { cn } from "@/lib/utils"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import type { BracketMatch } from "../schemas/bracket-schema"
import { matchChangeBlockReason } from "../utils/bracket-actions"
import { formatMatchDate, matchStatusLabel } from "../utils/bracket-matches"

type Props = { match: BracketMatch; onEdit?: (match: BracketMatch) => void; onDelete?: (match: BracketMatch) => void; highlight?: boolean }

function TeamLine({ name }: { name?: string | null }) {
  return <span className={cn("truncate", !name && "text-muted-foreground")}>{name ?? "A definir"}</span>
}

export function BracketMatchCard({ match, onEdit, onDelete, highlight }: Props) {
  const manage = onEdit && onDelete
  const blocked = matchChangeBlockReason(match)
  return (
    <li className={cn("flex flex-col rounded-lg bg-card", highlight && "ring-2 ring-foreground")}>
      <Link
        href={href("match", { id: match.match_id })}
        className="flex flex-col gap-1 rounded-lg p-3 font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="type-overline text-muted-foreground">{formatMatchDate(match.scheduled_date)}</span>
          {match.status !== "SCHEDULED" && <Badge variant={match.status === "IN_PROGRESS" ? "success" : "neutral"}>{matchStatusLabel[match.status]}</Badge>}
        </span>
        <TeamLine name={match.team1_name} />
        <TeamLine name={match.team2_name} />
        {highlight && <span className="sr-only">Jogo da sua equipe</span>}
      </Link>
      {manage && (
        <div className="flex flex-wrap items-center gap-1 border-t border-border px-2 py-1">
          <Button type="button" variant="ghost" size="sm" disabled={!!blocked} aria-describedby={blocked ? `blocked-${match.match_id}` : undefined} onClick={() => onEdit(match)}>
            <Pencil aria-hidden />
            Editar
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={!!blocked} aria-describedby={blocked ? `blocked-${match.match_id}` : undefined} onClick={() => onDelete(match)}>
            <Trash2 aria-hidden />
            Excluir
          </Button>
          {blocked && (
            <p id={`blocked-${match.match_id}`} className="type-small w-full px-1 text-text-secondary">
              {blocked}
            </p>
          )}
        </div>
      )}
    </li>
  )
}
