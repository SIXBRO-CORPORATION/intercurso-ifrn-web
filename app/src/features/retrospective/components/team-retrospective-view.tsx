"use client"

import { href } from "@/core/routes/route-registry"
import { ShareArtButton } from "@/features/share"
import { BackLink, Page } from "@/shared/components/page"
import { ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Card } from "@/shared/components/ui/card"
import { useTeamStory } from "../hooks/use-retrospective"

const DAY = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" })

export function TeamRetrospectiveView({ id }: { id: string }) {
  const story = useTeamStory(id)
  if (story.isPending) return <Page title="Retrospectiva da equipe"><ListSkeleton label="Carregando a história…" /></Page>
  if (story.isError) {
    return (
      <Page title="Retrospectiva da equipe">
        <ErrorState title="Não foi possível carregar a história da equipe." onRetry={() => story.refetch()} />
      </Page>
    )
  }

  const team = story.data
  const link = href("teamRetrospective", { id })
  const scorers = team.scorers.map((s) => `${s.name}, ${s.goals}`)
  const parts = [
    { title: "A origem", lines: [team.created_at ? `Começou em ${DAY.format(new Date(team.created_at))}.` : "Começou com um convite.", team.members.join(", ")] },
    { title: "Os jogos", lines: team.matches.map((m) => `${m.final ? "Final: " : ""}${m.opponent}, ${m.score}`) },
    { title: "Quem marcou", lines: scorers },
    { title: "A foto final", lines: [`${team.members.length} no time, ${team.wins} ${team.wins === 1 ? "vitória" : "vitórias"}${team.champion ? " e 1 taça" : ""}.`] },
  ]

  return (
    <Page
      title={team.name}
      subtitle={`${team.modality}${team.champion ? ", título da temporada" : ""}`}
      actions={<ShareArtButton label="Compartilhar" art={{ tone: team.champion ? "black" : "cream", tag: team.modality, title: team.name, subtitle: team.champion ? "Título da temporada" : "Nossa temporada", rows: scorers }} link={link} filename="equipe" />}
    >
      <div className="flex max-w-180 flex-col gap-4">
        <div>
          <BackLink href={href("retrospective")} label="Retrospectiva" />
        </div>
        {parts.map((part) => (
          <Card key={part.title} className="space-y-2 p-5">
            <h2 className="type-h3">{part.title}</h2>
            {part.lines.length ? part.lines.map((line, position) => <p key={`${position}-${line}`}>{line}</p>) : <p className="text-muted-foreground">Sem registro.</p>}
          </Card>
        ))}
      </div>
    </Page>
  )
}
