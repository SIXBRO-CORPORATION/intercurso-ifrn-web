import { Card } from "@/shared/components/ui/card"
import type { SeasonDetail } from "../schemas/season-schema"

export function SeasonStats({ season }: { season: SeasonDetail }) {
  const stats = [
    { label: "Equipes criadas", value: season.total_teams_created },
    { label: "Submetidas", value: season.total_teams_submitted },
    { label: "Aprovadas", value: season.total_teams_approved },
  ]
  return (
    <dl className="grid grid-cols-3 gap-3" aria-label="Estatísticas da temporada">
      {stats.map(({ label, value }) => (
        <Card key={label} className="space-y-1 p-4">
          <dd className="type-score text-[2rem] leading-none">{value}</dd>
          <dt className="type-small text-text-secondary">{label}</dt>
        </Card>
      ))}
    </dl>
  )
}
