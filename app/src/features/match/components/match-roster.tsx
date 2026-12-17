import { CircleDot } from "lucide-react"
import { Avatar } from "@/shared/components/ui/avatar"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { MatchDetail } from "../types/match"
import { playerCards } from "../utils/match-timeline"

type Side = "team1" | "team2"
const sideOf = (match: MatchDetail, side: Side) => ({ team: match[side], players: match[`${side}_players`] })

const athletes = (count: number) => `${count} ${count === 1 ? "atleta" : "atletas"}`

/** Elenco de uma equipe com os lances de cada atleta (página da partida). */
export function MatchRoster({ match, side }: { match: MatchDetail; side: Side }) {
  const { team, players } = sideOf(match, side)
  const name = team?.name ?? "A definir"
  const cards = playerCards(match.timeline)
  const goals = (id: string) => match.timeline.filter((e) => e.event_type === "GOAL" && e.player_id === id).length

  return (
    <section aria-label={`Elenco ${name}`} className="flex min-w-0 flex-col gap-4 rounded-xl bg-card p-6">
      <div className="flex items-center gap-3">
        <Avatar name={team?.name} src={resolvePhotoSrc(team?.photo)} />
        <div className="min-w-0">
          <h2 className="type-h3 truncate">{name}</h2>
          <p className="type-small font-semibold text-muted-foreground">{athletes(players.length)}</p>
        </div>
      </div>
      {players.length ? (
        <ul>
          {players.map(({ user_id, name }) => {
            const card = cards.get(user_id)
            const scored = goals(user_id)
            return (
              <li key={user_id} className="flex min-h-11 items-center justify-between gap-2 border-t border-border font-semibold">
                <span className="min-w-0 truncate">{name}</span>
                <span className="type-small flex shrink-0 items-center gap-2 font-extrabold text-text-secondary">
                  {scored > 0 && (
                    <span className="flex items-center gap-1">
                      <CircleDot className="size-4" aria-hidden />
                      {scored}
                      <span className="sr-only">{scored === 1 ? " gol" : " gols"}</span>
                    </span>
                  )}
                  {Array.from({ length: card?.yellow ?? 0 }, (_, i) => (
                    <span key={i} role="img" aria-label="Cartão amarelo" className="h-3.5 w-2.5 rounded-[2px] bg-card-yellow" />
                  ))}
                  {card?.expelled && <span className="text-faint">Expulso</span>}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="type-small text-muted-foreground">Elenco não disponível.</p>
      )}
    </section>
  )
}

/** Elencos lado a lado, sem lances (antes do jogo). */
export function MatchLineups({ match }: { match: MatchDetail }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="type-h2">Elencos</h2>
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {(["team1", "team2"] as const).map((side) => {
          const { team, players } = sideOf(match, side)
          return (
            <div key={side} className="flex min-w-0 flex-col gap-2">
              <h3 className="type-small font-bold text-muted-foreground">{team?.name ?? "A definir"}</h3>
              {players.length ? (
                <ul>
                  {players.map((p) => (
                    <li key={p.user_id} className="truncate border-t border-border py-3">{p.name}</li>
                  ))}
                </ul>
              ) : (
                <p className="border-t border-border py-3 text-muted-foreground">
                  {team ? "Elenco não disponível." : "O elenco aparece quando o adversário for definido."}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
