import { Fragment } from "react"
import { cn } from "@/lib/utils"
import { Avatar } from "@/shared/components/ui/avatar"
import type { BracketDetail, BracketMatch } from "../schemas/bracket-schema"
import { groupStatusLabel, playedMatches, signed } from "../utils/group-progress"

type Group = BracketDetail["groups"][number]
type Team = Group["teams"][number]

const COLUMNS: { label: string; title: string; value: (team: Team) => number | string; faint?: boolean; compact?: boolean }[] = [
  { label: "J", title: "Jogos", value: playedMatches, compact: true },
  { label: "V", title: "Vitórias", value: (t) => t.wins },
  { label: "E", title: "Empates", value: (t) => t.draws },
  { label: "D", title: "Derrotas", value: (t) => t.losses },
  { label: "GP", title: "Pontos ou gols a favor", value: (t) => t.goals_for, faint: true },
  { label: "GC", title: "Pontos ou gols contra", value: (t) => t.goals_against, faint: true },
  { label: "SG", title: "Saldo", value: (t) => signed(t.goals_difference), compact: true },
]

const head = "pb-2.5 text-[0.6875rem] leading-3.5 font-extrabold tracking-[0.08em] text-faint"
const num = "px-1.5 py-2.25 text-right text-sm"

export function GroupTable({ group, classified, matches, mine }: { group: Group; classified?: number | null; matches: BracketMatch[]; mine: Set<string> }) {
  const status = groupStatusLabel(group.name, matches)
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-xl bg-card px-3 pt-5 pb-3.5 sm:px-5">
      <div className="flex items-baseline justify-between gap-3 px-2">
        <h2 className="text-lg leading-6 font-extrabold">{group.name}</h2>
        {status && <span className="type-small font-semibold text-muted-foreground">{status}</span>}
      </div>
      <table className="w-full border-separate border-spacing-0 tabular-nums">
        <caption className="sr-only">Classificação do {group.name}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(head, "w-7")}><span className="sr-only">Posição</span></th>
            <th scope="col" className={cn(head, "px-2 text-left")}>EQUIPE</th>
            {COLUMNS.map(({ label, title, compact }) => (
              <th key={label} scope="col" className={cn(head, "px-1.5 text-right", !compact && "max-sm:hidden")}><abbr title={title} className="no-underline">{label}</abbr></th>
            ))}
            <th scope="col" className={cn(head, "px-2 text-right")}><abbr title="Pontos" className="no-underline">P</abbr></th>
          </tr>
        </thead>
        <tbody>
          {group.teams.map((team, i) => {
            const own = mine.has(team.team_id)
            const row = own ? "bg-muted" : ""
            return (
              <Fragment key={team.team_id}>
                {!!classified && i === classified && (
                  <tr>
                    <td colSpan={COLUMNS.length + 3} className="py-1.5">
                      <span className="flex items-center gap-2.5 text-[0.625rem] font-extrabold tracking-[0.12em] text-faint before:flex-1 before:border-t before:border-dashed before:border-border-strong after:flex-1 after:border-t after:border-dashed after:border-border-strong">
                        {classified === 1 ? "CLASSIFICA 1" : `CLASSIFICAM ${classified}`}
                      </span>
                    </td>
                  </tr>
                )}
                <tr>
                  <td className={cn(row, "rounded-l-[0.625rem] px-2 py-2.25 text-sm font-extrabold text-muted-foreground")}>{i + 1}</td>
                  <td className={cn(row, "w-full max-w-0 px-2 py-2.25")}>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Avatar size="xs" name={team.team_name ?? undefined} />
                      <span className={cn("truncate", own ? "font-extrabold" : "font-semibold")}>{team.team_name ?? "A definir"}</span>
                      {own && (
                        <>
                          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-foreground" />
                          <span className="sr-only">Sua equipe</span>
                        </>
                      )}
                    </span>
                  </td>
                  {COLUMNS.map(({ label, value, faint, compact }) => (
                    <td key={label} className={cn(row, num, faint ? "text-faint" : "text-text-secondary", !compact && "max-sm:hidden")}>{value(team)}</td>
                  ))}
                  <td className={cn(row, "rounded-r-[0.625rem] px-2 py-2.25 text-right font-extrabold")}>{team.points}</td>
                </tr>
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
