import { Card, CardHeader } from "@/shared/components/ui/card"
import type { MatchDetail } from "../../types/match"

export function SetHistory({ match: { sets, team1, team2 } }: { match: MatchDetail }) {
  return (
    <Card>
      <CardHeader title="Histórico de sets" />
      {sets.length ? (
        <ol className="divide-y divide-border px-6 pb-3">
          {sets.map(({ set_number, team1_points, team2_points }) => (
            <li key={set_number} className="flex min-h-12 items-center justify-between gap-3 py-2">
              <span className="type-h3">{set_number}º set</span>
              <span className="type-small text-text-secondary tabular-nums">
                {team1?.name} {team1_points} x {team2_points} {team2?.name}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-6 pb-6 text-muted-foreground">Nenhum set encerrado ainda.</p>
      )}
    </Card>
  )
}
