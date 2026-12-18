import { Fragment } from "react"
import { CircleDot } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MatchDetail } from "../types/match"
import { matchStory, periodFraction, periodName, scoreLabel } from "../utils/match-story"

const MARKS = new Set(["GOAL", "POINT", "CARD_YELLOW", "CARD_RED"])

/** Linha do jogo: uma barra por período, com gols e cartões da equipe 1 em cima e da equipe 2 embaixo. */
export function MatchProgress({ match }: { match: MatchDetail }) {
  const { num_periods: total, period_duration_minutes: minutes, overtime_duration_minutes: overtime, score_type } = match.modality_configuration ?? {}
  if (!total || !minutes) return null

  const { story, periods, reliable } = matchStory(match)
  const live = match.status === "IN_PROGRESS"
  // Cada prorrogação jogada ganha sua própria barra.
  const bars = Math.max(total, periods.length)
  const length = (i: number) => (i < total ? minutes : (overtime ?? minutes))
  // Em esportes de muitos pontos os marcadores se sobreporiam; sobra a barra com o placar por período.
  const events = story.flatMap((row) => (row.kind === "event" && row.clock !== null && MARKS.has(row.type) && score_type === "GOALS" ? [{ ...row, clock: row.clock }] : []))

  return (
    <div className="flex flex-col gap-2.5 border-t border-border px-5 pt-6 pb-7 md:px-10">
      <div className="flex justify-between gap-3 text-xs font-bold text-faint">
        <span>{match.team1?.name} em cima, {match.team2?.name} embaixo</span>
        <span className="max-sm:hidden">Linha do jogo</span>
      </div>
      <div aria-hidden className={cn("flex items-center gap-3", events.length ? "py-8.5" : "py-3")}>
        {Array.from({ length: bars }, (_, i) => {
          const period = periods[i]
          const done = !period ? 0 : period.closed || !live ? 1 : periodFraction(match.clock_seconds ?? 0, period.start, length(i))
          return (
            <Fragment key={i}>
              {i > 0 && <span className="h-4.5 w-0.5 shrink-0 bg-border-strong" />}
              <div className="relative h-1.5 flex-1 rounded-full bg-selected">
                <div className={cn("h-full rounded-full", live ? "bg-live" : "bg-faint")} style={{ width: `${done * 100}%` }} />
                {period &&
                  events
                    .filter((event) => event.period === period.number)
                    .map((event) => (
                      <span
                        key={event.id}
                        className={cn("absolute flex -translate-x-1/2 items-center gap-0.5", event.side === "home" ? "bottom-3.5 flex-col" : "top-3.5 flex-col-reverse")}
                        style={{ left: `${periodFraction(event.clock, period.start, length(i)) * 100}%` }}
                      >
                        <span className="text-[0.6875rem] leading-3.5 font-extrabold text-muted-foreground tabular-nums">{Math.floor(event.clock / 60)}&apos;</span>
                        {event.type.startsWith("CARD") ? (
                          <span className={cn("h-3 w-2.25 rounded-[2px]", event.type === "CARD_YELLOW" ? "bg-card-yellow" : "bg-card-red")} />
                        ) : (
                          <CircleDot className="size-4" />
                        )}
                      </span>
                    ))}
              </div>
            </Fragment>
          )
        })}
      </div>
      <div className="flex gap-3">
        {Array.from({ length: bars }, (_, i) => {
          const period = periods[i]
          const name = periodName(i + 1, total)
          const current = live && period && !period.closed
          return (
            <span key={i} className="type-small flex-1 font-semibold text-muted-foreground">
              {!period ? name : current ? `${name}, em andamento` : reliable ? `${name}, ${scoreLabel(period.score)}` : name}
            </span>
          )
        })}
      </div>
    </div>
  )
}

/** Parciais do vôlei, com o set atual em verde. */
export function SetsTable({ match }: { match: MatchDetail }) {
  const live = match.status === "IN_PROGRESS"
  const played = match.sets.length
  const toWin = match.modality_configuration?.sets_to_win
  const columns = live && toWin ? toWin * 2 - 1 : Math.max(1, played)
  const cell = "border-t border-border py-2.5 text-right text-[1.0625rem] font-extrabold"
  const rows = [
    { team: match.team1, points: match.sets.map((s) => s.team1_points), against: match.sets.map((s) => s.team2_points) },
    { team: match.team2, points: match.sets.map((s) => s.team2_points), against: match.sets.map((s) => s.team1_points) },
  ]

  return (
    <div className="overflow-x-auto border-t border-border px-5 pt-6 pb-7 md:px-10">
      <table className="w-full tabular-nums md:table-fixed">
        <thead>
          <tr className="text-xs text-faint">
            <th scope="col" className="w-2/5 pb-3 text-left font-extrabold tracking-[0.08em]">SETS</th>
            {Array.from({ length: columns }, (_, i) => (
              <th key={i} scope="col" className={cn("pb-3 text-right font-extrabold tracking-[0.08em]", live && i === played && "text-live")}>
                {i + 1}º{live && i === played && " AGORA"}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ team, points, against }, row) => (
            <tr key={team?.team_id ?? row}>
              <th scope="row" className="border-t border-border py-2.5 pr-3 text-left font-semibold">{team?.name ?? "A definir"}</th>
              {Array.from({ length: columns }, (_, i) => (
                <td key={i} className={cn(cell, i < played ? points[i] < against[i] && "text-muted-foreground" : "text-live")}>
                  {i < played ? points[i] : live && i === played ? team?.score : ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
