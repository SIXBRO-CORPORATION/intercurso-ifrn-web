import { href } from "@/core/routes/route-registry"
import { ShareArtButton } from "@/features/share"
import { cn } from "@/lib/utils"
import { EVENT_TYPES } from "../constants"
import type { MatchDetail } from "../types/match"
import { goalArt } from "../utils/match-art"
import { matchStory, type Score, type StoryEvent } from "../utils/match-story"

function EventMark({ type }: { type: string }) {
  if (type === "CARD_YELLOW" || type === "CARD_RED") {
    return <span aria-hidden className={cn("h-3.5 w-2.5 shrink-0 rounded-[2px]", type === "CARD_YELLOW" ? "bg-card-yellow" : "bg-card-red")} />
  }
  const Icon = EVENT_TYPES[type].icon
  return <Icon className="size-5 shrink-0" aria-hidden />
}

function StoryRow({ event, newest, share }: { event: StoryEvent; newest: boolean; share?: React.ReactNode }) {
  const home = event.side === "home"
  return (
    <div className={cn("relative grid min-h-10 grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] items-center rounded-md px-3 py-2.5", newest && "bg-live-soft")}>
      <span className={cn("flex min-w-0 items-center gap-2.5", home ? "col-start-1 row-start-1 flex-row-reverse text-right" : "col-start-3 row-start-1")}>
        <EventMark type={event.type} />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-bold wrap-break-word">{event.player ?? event.team}</span>
          <span className={cn("text-xs leading-4 font-semibold", newest ? "text-live" : "text-faint")}>{event.label}</span>
          {event.player && <span className="sr-only">{event.team}</span>}
        </span>
      </span>
      {event.clock === null ? (
        <span aria-hidden className={cn("col-start-2 row-start-1 size-2 justify-self-center rounded-full", newest ? "bg-live" : "bg-border-strong")} />
      ) : (
        <span className={cn("type-small col-start-2 row-start-1 justify-self-center rounded-[0.375rem] px-1.5 py-0.5 font-extrabold text-muted-foreground tabular-nums", newest ? "bg-live-soft" : "bg-card")}>
          {Math.floor(event.clock / 60)}&apos;
        </span>
      )}
      {share && <span className={cn("row-start-1 justify-self-center", home ? "col-start-3 justify-self-start" : "col-start-1 justify-self-end")}>{share}</span>}
    </div>
  )
}

/** Lances da partida, do mais recente para o mais antigo: equipe 1 à esquerda, equipe 2 à direita. */
export function MatchStory({ match }: { match: MatchDetail }) {
  const rows = matchStory(match).story.toReversed()
  const live = match.status === "IN_PROGRESS"
  const newest = live ? rows.find((row) => row.kind === "event")?.id : undefined

  return (
    <section aria-label="Lances" className="flex min-w-0 flex-col gap-4 rounded-xl bg-card p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="type-h2">Lances</h2>
        <span className="text-xs font-semibold text-faint">{live ? "Mais recentes primeiro" : "Partida encerrada"}</span>
      </div>
      {rows.length ? (
        <ol className="relative flex flex-col gap-1 before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-border">
          {rows.map((row) => (
            <li key={row.id} className="relative">
              {row.kind === "marker" ? (
                <div className="flex justify-center py-2">
                  <span className="rounded-full border border-border-strong bg-muted px-3 py-1 text-xs leading-4 font-bold">{row.label}</span>
                </div>
              ) : (
                <StoryRow
                  event={row}
                  newest={row.id === newest}
                  share={
                    "score" in row && row.score ? (
                      <ShareArtButton iconOnly label={`Compartilhar o gol de ${row.player ?? row.team}`} art={goalArt(match, { ...row, score: row.score as Score })} link={href("match", { id: match.match_id })} filename="gol" />
                    ) : undefined
                  }
                />
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-6 text-center text-muted-foreground">Os lances aparecem aqui assim que a partida andar.</p>
      )}
    </section>
  )
}
