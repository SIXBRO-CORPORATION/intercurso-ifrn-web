import Link from "next/link"
import { Trophy } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { isVolleyMatch, slotLabel, type Match } from "@/features/match"
import { cn } from "@/lib/utils"
import type { BracketMatch } from "../schemas/bracket-schema"
import { CARD, layoutRounds, THIRD_PLACE_GAP } from "../utils/bracket-layout"
import { groupKnockoutRounds } from "../utils/bracket-rounds"

type Results = Map<string, Match>
type Point = { x: number; y: number }

const at = ({ x, y }: Point) => ({ left: x, top: y })

function caption(match: BracketMatch) {
  if (match.status === "IN_PROGRESS") return "Ao vivo"
  if (match.status === "FINISHED") return "Encerrado"
  return slotLabel(match.scheduled_date ?? null, new Date()) ?? "Horário a definir"
}

function MatchCard({ match, result, mine, position }: { match: BracketMatch; result?: Match; mine: Set<string>; position: Point }) {
  const live = match.status === "IN_PROGRESS"
  const own = [match.team1_id, match.team2_id].some((id) => id && mine.has(id))
  const sides = [
    { id: match.team1_id, name: match.team1_name, team: result?.team1 },
    { id: match.team2_id, name: match.team2_name, team: result?.team2 },
  ].map((side) => {
    const other = side.team === result?.team1 ? result?.team2 : result?.team1
    const score = match.status === "SCHEDULED" || !side.team ? null : result && match.status === "FINISHED" && isVolleyMatch(result) ? (side.team.sets_won ?? 0) : side.team.score
    return {
      ...side,
      score,
      lost: match.status === "FINISHED" && !!result?.winner_id && result.winner_id !== side.id,
      leads: live && !!side.team && side.team.score > (other?.score ?? 0),
    }
  })
  const names = sides.map((side) => side.name ?? "A definir")
  const scores = sides.every((side) => side.score !== null) ? `, placar ${sides[0].score} x ${sides[1].score}` : ""

  return (
    <Link
      href={href("match", { id: match.match_id })}
      aria-label={`${names.join(" x ")}, ${caption(match)}${scores}`}
      style={{ ...at(position), ...CARD }}
      className={cn(
        "absolute flex flex-col justify-center gap-1 rounded-[0.875rem] border bg-card px-3.5 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
        own ? "border-text-secondary" : "border-border",
      )}
    >
      <span className={cn("flex items-center gap-1.5 text-[0.6875rem] leading-3.5 font-extrabold tracking-[0.06em] uppercase", live ? "text-live" : "text-muted-foreground")}>
        {live && <span className="size-1.5 rounded-full bg-live" />}
        {caption(match)}
      </span>
      {sides.map((side, i) => (
        <span key={i} className={cn("flex items-center justify-between gap-2 text-sm leading-5", side.lost || !side.name ? "font-semibold text-faint" : "font-extrabold")}>
          <span className="truncate">{side.name ?? "A definir"}</span>
          <span className={cn("tabular-nums", side.leads && "text-live")}>{side.score}</span>
        </span>
      ))}
    </Link>
  )
}

/** Chave do mata-mata: uma coluna por rodada e o título no fim. Rola na horizontal em telas estreitas. */
export function KnockoutChart({ matches, results, mine }: { matches: BracketMatch[]; results: Results; mine: Set<string> }) {
  const third = matches.find((match) => match.match_type === "THIRD_PLACE")
  const rounds = groupKnockoutRounds(matches.filter((match) => match !== third))
  const { placed, lines, title, finalY, width, height } = layoutRounds(rounds)
  const last = rounds.at(-1)!
  const final = last.matches.length === 1 ? last.matches[0] : undefined
  const winnerId = final && final.status === "FINISHED" ? results.get(final.match_id)?.winner_id : null
  const champion = winnerId ? (winnerId === final!.team1_id ? final!.team1_name : final!.team2_name) : null
  const finalX = placed.get(last.matches[0].match_id)!.x
  const thirdAt = { x: finalX, y: finalY + THIRD_PLACE_GAP }
  const bottom = third ? Math.max(height, thirdAt.y + CARD.height) : height
  const label = "absolute text-xs font-extrabold tracking-[0.1em] text-faint uppercase"

  return (
    <section className="flex flex-col gap-5 rounded-2xl bg-popover p-5 md:p-7">
      <h2 className="type-h2">Chave</h2>
      <div className="overflow-x-auto p-1" tabIndex={0} role="group" aria-label="Chave do mata-mata">
        <div className="relative mx-auto" style={{ width, height: bottom }}>
          <svg aria-hidden width={width} height={bottom} className="absolute inset-0 fill-none stroke-border-strong">
            {[...lines, `M${finalX + CARD.width} ${finalY + CARD.height / 2}H${title.x}`].map((d) => <path key={d} d={d} />)}
          </svg>
          {rounds.map((round, column) => (
            <h3 key={`${round.order}-${round.name}`} className={label} style={at({ x: placed.get(rounds[column].matches[0].match_id)!.x, y: 0 })}>{round.name}</h3>
          ))}
          <h3 className={label} style={at({ x: title.x, y: 0 })}>Título</h3>
          {rounds.flatMap((round) => round.matches).map((match) => (
            <MatchCard key={match.match_id} match={match} result={results.get(match.match_id)} mine={mine} position={placed.get(match.match_id)!} />
          ))}
          {third && (
            <>
              <h3 className={label} style={at({ x: thirdAt.x, y: thirdAt.y - 24 })}>Disputa de 3º</h3>
              <MatchCard match={third} result={results.get(third.match_id)} mine={mine} position={thirdAt} />
            </>
          )}
          <div
            style={{ ...at(title), width: CARD.width, height: 120 }}
            className={cn("absolute flex items-center gap-3.5 rounded-lg border p-4", champion ? "border-live-strong bg-live-soft" : "border-dashed border-border-strong")}
          >
            <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", champion ? "bg-live text-live-foreground" : "bg-muted text-faint")}>
              <Trophy className="size-6" aria-hidden />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className={cn("text-[0.6875rem] font-extrabold tracking-[0.1em]", champion ? "text-live" : "text-faint")}>CAMPEÃ</span>
              <span className={cn("truncate font-bold", !champion && "text-muted-foreground")}>{champion ?? "A definir"}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
