"use client"

import Link from "next/link"
import { useState } from "react"
import { href } from "@/core/routes/route-registry"
import { useActiveSeason } from "@/features/season"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { useBracket, useBrackets } from "../hooks/use-brackets"
import type { BracketMatch } from "../schemas/bracket-schema"
import { groupKnockoutRounds } from "../utils/bracket-rounds"

const LOADING = "Carregando chaveamento…"
const retryProps = (refetch: () => unknown) => ({
  title: "Não foi possível carregar o chaveamento.",
  description: "Verifique sua conexão e tente novamente.",
  onRetry: () => refetch(),
})

function MatchLink({ match }: { match: BracketMatch }) {
  return (
    <Link href={href("match", { id: match.match_id })} className="type-small flex justify-between gap-2 py-2">
      <span>
        {match.team1_name ?? "A definir"} x {match.team2_name ?? "A definir"}
      </span>
      <span className="text-text-secondary">{match.group_name ?? ""}</span>
    </Link>
  )
}

function BracketDetail({ id }: { id: string }) {
  const bracket = useBracket(id)
  if (bracket.isPending) return <ListSkeleton label={LOADING} />
  if (bracket.isError) return <ErrorState {...retryProps(bracket.refetch)} />

  const rounds = groupKnockoutRounds(bracket.data.matches)
  const groupMatches = bracket.data.matches.filter((match) => match.match_category === "GROUP")

  return (
    <div className="space-y-6">
      {bracket.data.groups.map((group) => (
        <Card key={group.group_id} className="p-4">
          <h3 className="type-h3">{group.name}</h3>
          <ul className="divide-y divide-border">
            {group.teams.map((team) => (
              <li key={team.team_id} className="type-small flex justify-between py-2">
                <span>{team.team_name ?? "—"}</span>
                <span>{team.points} pts</span>
              </li>
            ))}
          </ul>
        </Card>
      ))}
      {groupMatches.length > 0 && (
        <Card className="divide-y divide-border px-4">
          {groupMatches.map((match) => (
            <MatchLink key={match.match_id} match={match} />
          ))}
        </Card>
      )}
      {rounds.map((round) => (
        <Card key={`${round.order}-${round.name}`} className="px-4">
          <h3 className="type-h3 pt-4">{round.name}</h3>
          <div className="divide-y divide-border">
            {round.matches.map((match) => (
              <MatchLink key={match.match_id} match={match} />
            ))}
          </div>
        </Card>
      ))}
      {bracket.data.matches.length === 0 && <EmptyState title="Nenhuma partida neste chaveamento." />}
    </div>
  )
}

export function BracketView({ initialId }: { initialId?: string }) {
  const season = useActiveSeason()
  const brackets = useBrackets(season.data?.season_id)
  const [chosen, setChosen] = useState<string>()

  if (season.isPending || (!!season.data && brackets.isPending)) return <ListSkeleton label={LOADING} />
  if (season.isError) return <ErrorState {...retryProps(season.refetch)} />
  if (brackets.isError) return <ErrorState {...retryProps(brackets.refetch)} />
  if (!brackets.data?.length) {
    return <EmptyState title="Nenhum chaveamento disponível." description="Os chaveamentos aparecem quando a temporada os define." />
  }

  const wanted = chosen ?? initialId
  const selected = brackets.data.some((bracket) => bracket.bracket_id === wanted) ? wanted! : brackets.data[0].bracket_id

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {brackets.data.map((bracket) => (
          <Button
            key={bracket.bracket_id}
            size="sm"
            variant={bracket.bracket_id === selected ? "default" : "secondary"}
            onClick={() => setChosen(bracket.bracket_id)}
          >
            {bracket.modality_name ?? "Modalidade"}
          </Button>
        ))}
      </div>
      <BracketDetail id={selected} />
    </div>
  )
}
