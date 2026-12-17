"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { href } from "@/core/routes/route-registry"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { MAX_PAGE_SIZE, slotLabel, useMatches, type Match } from "@/features/match"
import { useActiveSeason } from "@/features/season"
import { useTeams } from "@/features/team"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState } from "@/shared/components/request-states"
import { Avatar } from "@/shared/components/ui/avatar"
import { Chip } from "@/shared/components/ui/chip"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs"
import { useBracket, useBrackets } from "../hooks/use-brackets"
import type { BracketDetail, BracketMatch, BracketSummary } from "../schemas/bracket-schema"
import { signed } from "../utils/group-progress"
import { GroupsPlaceholder, GroupsSkeleton } from "./bracket-skeleton"
import { GroupTable } from "./group-table"
import { KnockoutChart } from "./knockout-chart"

const LOADING = "Carregando a tabela…"
const retryProps = (refetch: () => unknown) => ({
  title: "Não foi possível carregar a tabela.",
  description: "Verifique sua conexão e tente de novo.",
  onRetry: () => refetch(),
})

/** Situação da equipe do usuário no grupo e o próximo jogo dela. */
function MyTeamStanding({ bracket, mine }: { bracket: BracketDetail; mine: Set<string> }) {
  const group = bracket.groups.find((g) => g.teams.some((team) => mine.has(team.team_id)))
  const position = group?.teams.findIndex((team) => mine.has(team.team_id)) ?? -1
  if (!group || position < 0) return null
  const team = group.teams[position]
  const next = bracket.matches
    .filter((match) => match.status === "SCHEDULED" && match.scheduled_date && [match.team1_id, match.team2_id].includes(team.team_id))
    .sort((a, b) => Date.parse(a.scheduled_date!) - Date.parse(b.scheduled_date!))[0]
  const rival = next && (next.team1_id === team.team_id ? next.team2_name : next.team1_name)

  return (
    <section aria-label="Sua equipe" className="flex flex-wrap items-center gap-6 rounded-xl bg-card px-6 py-5">
      <div className="flex flex-[1_1_18rem] items-center gap-4">
        <Avatar name={team.team_name ?? undefined} className="size-14 text-lg" />
        <div className="flex flex-col gap-1">
          <p className="type-h2">{team.team_name}, {position + 1}º do {group.name}</p>
          <p className="type-small text-muted-foreground">
            {team.wins} {team.wins === 1 ? "vitória" : "vitórias"}, saldo {signed(team.goals_difference)}, {team.points} {team.points === 1 ? "ponto" : "pontos"}.
          </p>
        </div>
      </div>
      {next && (
        <Link href={href("match", { id: next.match_id })} className="flex flex-col gap-1 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring sm:border-l sm:border-border sm:pl-6">
          <span className="type-overline text-faint">Próximo</span>
          <span className="font-extrabold">{rival ? `Contra ${rival}` : "Adversária a definir"}</span>
          <span className="type-small text-muted-foreground">{slotLabel(next.scheduled_date!, new Date())}</span>
        </Link>
      )}
    </section>
  )
}

function PendingMatch({ match }: { match: BracketMatch }) {
  const live = match.status === "IN_PROGRESS"
  return (
    <Link
      href={href("match", { id: match.match_id })}
      aria-label={`${match.team1_name ?? "A definir"} x ${match.team2_name ?? "A definir"}, ${match.group_name ?? ""}`}
      className="flex min-w-0 flex-col gap-3 rounded-lg bg-card p-5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className={`type-overline ${live ? "text-live" : "text-muted-foreground"}`}>
        {live ? "Ao vivo" : (slotLabel(match.scheduled_date ?? null, new Date()) ?? "Horário a definir")}
      </span>
      <span className="flex flex-col gap-2">
        {[match.team1_name, match.team2_name].map((name, i) => (
          <span key={i} className="flex items-center gap-2.5 font-bold">
            <Avatar size="xs" name={name ?? undefined} />
            <span className="truncate">{name ?? "A definir"}</span>
          </span>
        ))}
      </span>
      {match.group_name && <span className="type-small border-t border-border pt-3 text-text-secondary">{match.group_name}</span>}
    </Link>
  )
}

function Groups({ bracket, mine }: { bracket: BracketDetail; mine: Set<string> }) {
  const pending = bracket.matches.filter((match) => match.match_category === "GROUP" && match.status !== "FINISHED")
  return (
    <div className="flex flex-col gap-8">
      <MyTeamStanding bracket={bracket} mine={mine} />
      <div className="grid gap-5 lg:grid-cols-2">
        {bracket.groups.map((group) => (
          <GroupTable key={group.group_id} group={group} classified={bracket.classified_per_group} matches={bracket.matches} mine={mine} />
        ))}
      </div>
      {pending.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="type-h2">Jogos que ainda mexem na tabela</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {pending.map((match) => <PendingMatch key={match.match_id} match={match} />)}
          </div>
        </section>
      )}
    </div>
  )
}

type FrameProps = { subtitle?: string; tabs?: ReactNode; chips?: ReactNode; children: ReactNode }

function Frame({ subtitle, tabs, chips, children }: FrameProps) {
  return (
    <Page title="Tabela" subtitle={subtitle} actions={tabs}>
      {chips}
      {children}
    </Page>
  )
}

function BracketDetailView({ summary, seasonId, chips }: { summary: BracketSummary; seasonId: string; chips: ReactNode }) {
  const { status } = useAuth()
  const bracket = useBracket(summary.bracket_id)
  const teams = useTeams({ seasonId }, status === "authenticated")
  // O chaveamento não traz placar; ele vem da lista de partidas. Se falhar, a chave aparece sem os números.
  // shortcut: cobre as 100 primeiras partidas da modalidade; paginar se um chaveamento passar disso.
  const scores = useMatches({ season_id: seasonId, modality_id: summary.modality_id, status: "", date_from: "", date_to: "", page: 1, size: MAX_PAGE_SIZE })
  const [chosen, setChosen] = useState<{ bracketId: string; phase: string }>()
  const name = summary.modality_name ?? "Modalidade"

  const groups = bracket.data?.groups ?? []
  const matches = bracket.data?.matches ?? []
  const mine = new Set(teams.data?.map((team) => team.team_id))
  const knockout = matches.filter((match) => match.match_category === "KNOCKOUT" && match.round_order != null)
  const results = new Map((scores.data?.items ?? []).map((match: Match) => [match.match_id, match]))
  const groupMatches = matches.filter((match) => match.match_category === "GROUP")
  const groupsDone = groupMatches.length > 0 && groupMatches.every((match) => match.status === "FINISHED")
  const both = groups.length > 0 && knockout.length > 0
  const initial = groups.length && !(both && groupsDone) ? "groups" : "knockout"
  const phase = chosen?.bracketId === summary.bracket_id ? chosen.phase : initial

  return (
    <Tabs value={phase} onValueChange={(value) => setChosen({ bracketId: summary.bracket_id, phase: value })} className="contents">
      <Frame
        subtitle={groups.length || knockout.length ? `${name}, ${phase === "groups" ? "fase de grupos" : "mata-mata"}` : name}
        chips={chips}
        tabs={
          both && (
            <TabsList aria-label="Fase">
              <TabsTrigger value="groups">Grupos</TabsTrigger>
              <TabsTrigger value="knockout">Mata-mata</TabsTrigger>
            </TabsList>
          )
        }
      >
        {bracket.isPending && <GroupsSkeleton label={LOADING} />}
        {bracket.isError && !bracket.data && <ErrorState {...retryProps(bracket.refetch)} />}
        {bracket.data && !groups.length && !knockout.length && (
          <EmptyState title="Nenhuma partida neste chaveamento." description="Os confrontos aparecem aqui depois do sorteio." />
        )}
        {bracket.data && groups.length > 0 && (
          <TabsContent value="groups"><Groups bracket={bracket.data} mine={mine} /></TabsContent>
        )}
        {knockout.length > 0 && (
          <TabsContent value="knockout"><KnockoutChart matches={knockout} results={results} mine={mine} /></TabsContent>
        )}
      </Frame>
    </Tabs>
  )
}

export function BracketView({ initialId }: { initialId?: string }) {
  const season = useActiveSeason()
  const brackets = useBrackets(season.data?.season_id)
  const [chosen, setChosen] = useState<string>()

  if (season.isPending || (!!season.data && brackets.isPending)) return <Frame><GroupsSkeleton label={LOADING} /></Frame>
  if (season.isError && !season.data) return <Frame><ErrorState {...retryProps(season.refetch)} /></Frame>
  if (brackets.isError && !brackets.data) return <Frame><ErrorState {...retryProps(brackets.refetch)} /></Frame>
  if (!season.data || !brackets.data?.length) {
    return (
      <Frame>
        <section role="status" className="flex flex-wrap items-center gap-10 rounded-3xl bg-card p-6 md:p-10">
          <div className="flex flex-[1_1_20rem] flex-col gap-3.5">
            <h2 className="text-[2rem] leading-tight font-extrabold tracking-[-0.02em] md:text-[2.5rem]">A tabela ainda não saiu</h2>
            <p className="max-w-110 text-base text-muted-foreground">Os grupos e o mata-mata aparecem aqui assim que a organização montar a chave.</p>
          </div>
          <div className="flex-[1_1_26rem] max-sm:basis-full"><GroupsPlaceholder /></div>
        </section>
      </Frame>
    )
  }

  const wanted = chosen ?? initialId
  const selected = brackets.data.find((bracket) => bracket.bracket_id === wanted) ?? brackets.data[0]

  return (
    <BracketDetailView
      summary={selected}
      seasonId={season.data.season_id}
      chips={
        <div role="group" aria-label="Modalidade" className="-m-1 flex gap-2 overflow-x-auto [scrollbar-width:none] p-1 side:flex-wrap">
          {brackets.data.map((bracket) => (
            <Chip key={bracket.bracket_id} selected={bracket === selected} className="h-10 px-4.5 text-sm" onClick={() => setChosen(bracket.bracket_id)}>
              {bracket.modality_name ?? "Modalidade"}
            </Chip>
          ))}
        </div>
      }
    />
  )
}
