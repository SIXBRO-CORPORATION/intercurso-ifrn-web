"use client"

import Link from "next/link"
import { useState } from "react"
import { Plus } from "lucide-react"
import { hasRole } from "@/core/routes/match-route"
import { href } from "@/core/routes/route-registry"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { useActiveSeason } from "@/features/season"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Chip } from "@/shared/components/ui/chip"
import { BRACKET_FORMAT_LABELS, BRACKET_STATUS_BADGES } from "../constants"
import { useBracket, useBrackets } from "../hooks/use-brackets"
import type { BracketDetail as BracketDetailData, BracketMatch } from "../schemas/bracket-schema"
import { groupKnockoutRounds } from "../utils/bracket-rounds"
import { BracketAdminBar } from "./bracket-admin-bar"
import { BracketGroups } from "./bracket-groups"
import { BracketMatchCard } from "./bracket-match-card"
import { DeleteMatchDialog, EditMatchDialog } from "./match-change-dialogs"

const LOADING = "Carregando chaveamento…"
const retryProps = (refetch: () => unknown) => ({
  title: "Não foi possível carregar o chaveamento.",
  description: "Verifique sua conexão e tente novamente.",
  onRetry: () => refetch(),
})

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="type-h2">{title}</h3>
      {children}
    </section>
  )
}

function BracketDetail({ id, manage }: { id: string; manage: boolean }) {
  const bracket = useBracket(id)
  const [editing, setEditing] = useState<BracketMatch | null>(null)
  const [deleting, setDeleting] = useState<BracketMatch | null>(null)

  if (bracket.isPending) return <ListSkeleton label={LOADING} />
  if (bracket.isError) return <ErrorState {...retryProps(bracket.refetch)} />

  const data: BracketDetailData = bracket.data
  const rounds = groupKnockoutRounds(data.matches)
  const groupMatches = data.matches.filter((match) => match.match_category === "GROUP")
  const actions = manage ? { onEdit: setEditing, onDelete: setDeleting } : {}
  const status = BRACKET_STATUS_BADGES[data.status]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={status.variant}>{status.label}</Badge>
        <span className="type-small text-text-secondary">
          {BRACKET_FORMAT_LABELS[data.format]} · {data.finished_matches} de {data.total_matches} partidas encerradas
        </span>
      </div>
      {manage && <BracketAdminBar bracket={data} />}
      {data.groups.length > 0 && (
        <Section title="Grupos">
          <BracketGroups groups={data.groups} classified={data.classified_per_group} />
        </Section>
      )}
      {groupMatches.length > 0 && (
        <Section title="Jogos da fase de grupos">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {groupMatches.map((match) => (
              <BracketMatchCard key={match.match_id} match={match} {...actions} />
            ))}
          </ul>
        </Section>
      )}
      {rounds.length > 0 && (
        <Section title="Mata-mata">
          <div className="flex gap-4 overflow-x-auto pb-2">
            {rounds.map((round) => (
              <section key={`${round.order}-${round.name}`} aria-label={round.name} className="w-60 shrink-0 space-y-2">
                <h4 className="type-overline text-muted-foreground">{round.name}</h4>
                <ul className="space-y-2">
                  {round.matches.map((match) => (
                    <BracketMatchCard key={match.match_id} match={match} {...actions} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Section>
      )}
      {data.matches.length === 0 && <EmptyState title="Nenhuma partida neste chaveamento." />}
      {editing && <EditMatchDialog bracket={data} match={editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteMatchDialog match={deleting} onClose={() => setDeleting(null)} />}
    </div>
  )
}

export function BracketView({ initialId }: { initialId?: string }) {
  const { user } = useAuth()
  const manage = hasRole(user?.role, "MONITOR")
  const season = useActiveSeason()
  const brackets = useBrackets(season.data?.season_id)
  const [chosen, setChosen] = useState<string>()

  if (season.isPending || (!!season.data && brackets.isPending)) return <ListSkeleton label={LOADING} />
  if (season.isError) return <ErrorState {...retryProps(season.refetch)} />
  if (brackets.isError) return <ErrorState {...retryProps(brackets.refetch)} />

  const createLink = manage && (
    <Button asChild size="sm" className="self-end">
      <Link href={href("createBracket")}>
        <Plus aria-hidden />
        Criar chaveamento
      </Link>
    </Button>
  )

  if (!brackets.data?.length) {
    return (
      <div className="flex flex-col gap-4">
        {createLink}
        <EmptyState title="Nenhum chaveamento disponível." description="Os chaveamentos aparecem quando a temporada os define." />
      </div>
    )
  }

  const wanted = chosen ?? initialId
  const selected = brackets.data.some((bracket) => bracket.bracket_id === wanted) ? wanted! : brackets.data[0].bracket_id

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {brackets.data.map((bracket) => (
          <Chip key={bracket.bracket_id} selected={bracket.bracket_id === selected} onClick={() => setChosen(bracket.bracket_id)}>
            {bracket.modality_name ?? "Modalidade"}
          </Chip>
        ))}
        {createLink && <span className="ml-auto">{createLink}</span>}
      </div>
      <BracketDetail key={selected} id={selected} manage={manage} />
    </div>
  )
}
