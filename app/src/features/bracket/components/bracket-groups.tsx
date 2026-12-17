import { Card } from "@/shared/components/ui/card"
import type { BracketDetail } from "../schemas/bracket-schema"

export function BracketGroups({ groups, classified }: { groups: BracketDetail["groups"]; classified?: number | null }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {groups.map((group) => (
        <Card key={group.group_id} className="overflow-x-auto border border-border p-5">
          <table className="w-full min-w-72 text-left">
            <caption className="type-h3 pb-2 text-left">{group.name}</caption>
            <thead className="type-overline text-muted-foreground">
              <tr>
                <th scope="col" className="pb-1 font-semibold">Equipe</th>
                <th scope="col" className="px-1 pb-1 text-right font-semibold">P</th>
                <th scope="col" className="px-1 pb-1 text-right font-semibold">V</th>
                <th scope="col" className="px-1 pb-1 text-right font-semibold">E</th>
                <th scope="col" className="px-1 pb-1 text-right font-semibold">D</th>
                <th scope="col" className="pb-1 pl-1 text-right font-semibold">SG</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {group.teams.map((team, index) => (
                <tr key={team.team_id} className={classified && index < classified ? "font-semibold" : "text-text-secondary"}>
                  <th scope="row" className="py-2 pr-2 font-[inherit]">
                    <span className="mr-2 text-muted-foreground">{index + 1}</span>
                    {team.team_name ?? "—"}
                  </th>
                  <td className="px-1 text-right">{team.points}</td>
                  <td className="px-1 text-right">{team.wins}</td>
                  <td className="px-1 text-right">{team.draws}</td>
                  <td className="px-1 text-right">{team.losses}</td>
                  <td className="pl-1 text-right">{team.goals_difference}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ))}
    </div>
  )
}
