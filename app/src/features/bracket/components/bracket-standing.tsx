"use client"

import Link from "next/link"
import { useState } from "react"
import { Trophy } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { cn } from "@/lib/utils"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import type { BracketDetail, BracketMatch } from "../schemas/bracket-schema"
import { formatMatchDate } from "../utils/bracket-matches"
import { campaign, groupOrigin, type elimination, type podium, type qualification } from "../utils/bracket-standing"

const MINE = "ring-2 ring-foreground"

function MatchLink({ match }: { match: BracketMatch }) {
  return (
    <Link href={href("match", { id: match.match_id })} className="flex flex-col rounded-lg bg-muted p-3 font-semibold outline-none hover:bg-selected focus-visible:ring-3 focus-visible:ring-ring">
      <span className="type-overline text-muted-foreground">{formatMatchDate(match.scheduled_date)}</span>
      <span>
        {match.team1_name ?? "A definir"} x {match.team2_name ?? "A definir"}
      </span>
    </Link>
  )
}

export function QualificationPanel({ data, mine }: { data: NonNullable<ReturnType<typeof qualification>>; mine: Set<string> }) {
  return (
    <Card className="space-y-4 p-5">
      <header>
        <h3 className="type-h2">Vagas no mata-mata</h3>
        <p className="type-small text-muted-foreground">
          {data.decided} de {data.total} definidas
        </p>
      </header>
      <ul className="grid gap-2 sm:grid-cols-2">
        {data.slots.map((slot) => (
          <li key={slot.key} className={cn("rounded-lg bg-muted p-3", !slot.guaranteed && "text-text-secondary", slot.teamIds.some((id) => mine.has(id)) && MINE)}>
            <p className="font-semibold">{slot.names}</p>
            <p className="type-small">{slot.detail}</p>
          </li>
        ))}
      </ul>
      {data.pending.length > 0 && (
        <>
          <h4 className="type-h3">Faltam estes jogos</h4>
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.pending.map((match) => (
              <li key={match.match_id}>
                <MatchLink match={match} />
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="type-small text-muted-foreground">Os confrontos são sorteados quando as vagas fecharem.</p>
    </Card>
  )
}

/** Revelação só visual de um sorteio que o backend já fez. */
export function DrawReveal({ ties, groups, mine, onDone }: { ties: BracketMatch[]; groups: BracketDetail["groups"]; mine: Set<string>; onDone: () => void }) {
  const [shown, setShown] = useState(0)
  const all = shown === ties.length
  const team = (id: string, name: string | null | undefined) => (
    <span className="flex flex-col">
      <span className="font-semibold">{name}</span>
      <span className="type-small text-muted-foreground">
        {groupOrigin(groups, id)}
        {mine.has(id) && " · Sua equipe"}
      </span>
    </span>
  )

  return (
    <Card className="space-y-4 p-5">
      <header>
        <h3 className="type-h2">Sorteio do mata-mata</h3>
        <p className="type-small text-muted-foreground">O sorteio já aconteceu. Aqui você revela um por um.</p>
      </header>
      <ol aria-live="polite" className="space-y-2">
        {ties.map((tie, index) => (
          <li key={tie.match_id} className={cn("flex items-center gap-3 rounded-lg bg-muted p-3", index < shown && (mine.has(tie.team1_id!) || mine.has(tie.team2_id!)) && MINE)}>
            <span className="type-overline text-muted-foreground">{index + 1}</span>
            {index < shown ? (
              <span className="flex flex-wrap items-center gap-3 motion-safe:animate-in motion-safe:fade-in-0">
                {team(tie.team1_id!, tie.team1_name)}
                <span className="text-faint">x</span>
                {team(tie.team2_id!, tie.team2_name)}
              </span>
            ) : (
              <span className="text-muted-foreground">A sortear</span>
            )}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={all ? onDone : () => setShown(shown + 1)}>
          {all ? "Ver a chave" : shown === 0 ? "Revelar o primeiro" : "Revelar o próximo"}
        </Button>
        {!all && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Ver tudo de uma vez
          </Button>
        )}
      </div>
    </Card>
  )
}

function Numbers({ items }: { items: [string | number, string][] }) {
  return (
    <dl className="flex flex-wrap gap-6">
      {items.map(([value, label]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="type-small text-muted-foreground">{label}</dt>
          <dd className="type-title tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function EliminatedPanel({ bracket, teamId, name, data }: { bracket: BracketDetail; teamId: string; name: string; data: NonNullable<ReturnType<typeof elimination>> }) {
  const { wins, scored } = campaign(bracket, teamId)
  return (
    <Card className="space-y-4 p-5">
      <header>
        <h3 className="type-h2">
          {name} parou {/^(Quartas|Oitavas)/.test(data.stage) ? "nas" : "na"} {data.stage}
        </h3>
        {data.loss?.score && (
          <p className="type-small text-muted-foreground">
            {data.loss.score} para {data.loss.opponent}
          </p>
        )}
      </header>
      <Numbers items={[[wins, "vitórias"], [scored, "marcados"]]} />
      {data.third && data.third.status !== "FINISHED" && (
        <div className="space-y-2">
          <h4 className="type-h3">Ainda tem jogo: disputa de 3º lugar</h4>
          <MatchLink match={data.third} />
        </div>
      )}
    </Card>
  )
}

export function ChampionPanel({ bracket, places }: { bracket: BracketDetail; places: NonNullable<ReturnType<typeof podium>> }) {
  const [champion] = places
  const { games, wins, scored, conceded } = campaign(bracket, champion.id)
  return (
    <Card className="space-y-4 p-5">
      <header className="flex items-center gap-3">
        <Trophy className="size-8" aria-hidden />
        <h3 className="type-title">Campeã: {champion.name}</h3>
      </header>
      <ol aria-label="Pódio" className="flex flex-wrap gap-2">
        {places.map((place, index) => (
          <li key={place.id} className="rounded-lg bg-muted px-4 py-2 font-semibold">
            {index + 1}º {place.name}
          </li>
        ))}
      </ol>
      <h4 className="type-h3">A campanha</h4>
      <Numbers items={[[wins, "vitórias"], [scored - conceded, "de saldo"], [scored, "marcados"]]} />
      <ul className="divide-y divide-border">
        {games.map((game) => (
          <li key={game.id}>
            <Link href={href("match", { id: game.id })} className="flex min-h-11 items-center justify-between gap-3 py-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
              <span className="min-w-0">
                <span className="type-overline block text-muted-foreground">{game.stage}</span>
                {game.opponent}
              </span>
              <span className="font-semibold tabular-nums">{game.score}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
