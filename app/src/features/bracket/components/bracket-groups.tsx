"use client"

import { useState } from "react"
import { href } from "@/core/routes/route-registry"
import { ShareArtButton } from "@/features/share"
import { cn } from "@/lib/utils"
import { Card } from "@/shared/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/components/ui/dialog"
import { TIEBREAK_CRITERIA } from "../constants"
import type { BracketDetail } from "../schemas/bracket-schema"

type Group = BracketDetail["groups"][number]
type Tie = { group: string; ahead: Group["teams"][number]; behind: Group["teams"][number]; decided: keyof typeof TIEBREAK_CRITERIA }

// Sem jogo disputado o backend devolve DRAW_LOTS: não há o que explicar ainda.
const played = (team?: Group["teams"][number]) => !!team && team.wins + team.draws + team.losses > 0

type Props = { groups: Group[]; classified?: number | null; mine?: Set<string> }

export function BracketGroups({ groups, classified, mine }: Props) {
  const [tie, setTie] = useState<Tie | null>(null)

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {groups.map((group) => (
        <Card key={group.group_id} className="overflow-x-auto p-5">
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
                <tr key={team.team_id} className={cn(classified && index < classified ? "font-semibold" : "text-text-secondary", mine?.has(team.team_id) && "bg-selected")}>
                  <th scope="row" className="py-2 pr-2 font-[inherit]">
                    <span className="mr-2 text-muted-foreground">{index + 1}</span>
                    {team.team_name ?? "—"}
                    {mine?.has(team.team_id) && <span className="sr-only"> (sua equipe)</span>}
                    {team.tiebreak_criterion && team.tiebreak_criterion in TIEBREAK_CRITERIA && played(team) && played(group.teams[index + 1]) && (
                      <button
                        type="button"
                        aria-label={`Por que ${team.team_name} ficou à frente`}
                        onClick={() => setTie({ group: group.name, ahead: team, behind: group.teams[index + 1], decided: team.tiebreak_criterion as Tie["decided"] })}
                        className="ml-2 rounded-full bg-muted px-2 font-bold outline-none hover:bg-selected focus-visible:ring-3 focus-visible:ring-ring"
                      >
                        =
                      </button>
                    )}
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
          {group.teams.some(played) && (
            <ShareArtButton
              label={`Compartilhar classificação do ${group.name}`}
              art={{ tone: "cream", tag: group.name, title: "Classificação", rows: group.teams.map((team, index) => `${index + 1}º ${team.team_name ?? "—"}  ${team.points} pts`) }}
              link={href("bracket")}
              filename="classificacao"
            >
              Compartilhar
            </ShareArtButton>
          )}
        </Card>
      ))}
      {tie && (
        <Dialog open onOpenChange={(open) => !open && setTie(null)}>
          <DialogContent>
            <DialogTitle>
              {tie.ahead.team_name} ficou à frente de {tie.behind.team_name}
            </DialogTitle>
            <DialogDescription>
              {tie.group}: empate em {tie.ahead.points} pontos
            </DialogDescription>
            <p className="text-center font-bold">Decidiu: {TIEBREAK_CRITERIA[tie.decided]}</p>
            <ol aria-label="Ordem de desempate" className="list-decimal space-y-1 pl-6">
              {Object.entries(TIEBREAK_CRITERIA).map(([key, label]) => (
                <li key={key} className={key === tie.decided ? "font-bold" : "text-muted-foreground"}>
                  {label}
                </li>
              ))}
            </ol>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
