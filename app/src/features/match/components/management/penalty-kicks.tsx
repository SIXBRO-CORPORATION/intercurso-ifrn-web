import { Check, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card, CardHeader } from "@/shared/components/ui/card"
import type { MatchDetail } from "../../types/match"
import { penaltyKicks } from "../../utils/match-penalties"

export function PenaltyKicks({ match }: { match: MatchDetail }) {
  const kicks = penaltyKicks(match)
  return (
    <Card>
      <CardHeader title="Cobranças" />
      {kicks.length ? (
        <ol className="divide-y divide-border px-6 pb-3">
          {kicks.map(({ id, team, player, scored, order }) => {
            const Icon = scored ? Check : X
            return (
              <li key={id} className="flex min-h-12 items-center gap-3 py-2">
                <span
                  className={cn(
                    "grid size-7.5 shrink-0 place-items-center rounded-full border",
                    scored ? "border-live text-live" : "border-border-strong text-faint",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  <span className="sr-only">{scored ? "Convertido" : "Perdido"}</span>
                </span>
                <p className="min-w-0 flex-1 truncate font-semibold">{[team, player].filter(Boolean).join(", ")}</p>
                <span className="type-small shrink-0 text-muted-foreground">{order}ª cobrança</span>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="px-6 pb-6 text-muted-foreground">Nenhuma cobrança ainda.</p>
      )}
    </Card>
  )
}
