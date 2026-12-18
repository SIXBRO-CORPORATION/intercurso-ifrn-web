"use client"

import { useState } from "react"
import { TriangleAlert } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { cn } from "@/lib/utils"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, InlineError } from "@/shared/components/request-states"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { Avatar } from "@/shared/components/ui/avatar"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs"
import { useCorrectEvent } from "../hooks/use-correct-event"
import { useMatch } from "../hooks/use-match"
import type { MatchDetail } from "../types/match"
import { eventGroups, type EventListRow } from "../utils/event-groups"
import { eventImpact, type EventImpact } from "../utils/event-impact"
import { eventRow } from "../utils/event-row"
import { parseMatchActionError } from "../utils/match-action-error"
import { isVolleyMatch } from "../utils/match-card"
import { minuteLabel } from "../utils/match-console"
import { consoleTitle } from "./console-header"
import { EVENT_TYPES } from "../constants"
import { matchWinnerTeam } from "../utils/match-finish"

const PAGE_LIMIT = 10

type Delete = Extract<EventImpact, { kind: "delete" }>

function Summary({ match }: { match: MatchDetail }) {
  const { team1, team2 } = match
  const volley = isVolleyMatch(match)
  const winner = matchWinnerTeam(match)
  const done = match.status === "FINISHED"
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-3xl bg-card px-6 py-5" aria-label="Resultado">
      <div className="flex min-w-0 items-center gap-4">
        <Avatar name={team1?.name} src={team1?.photo} />
        <span className="truncate text-lg font-extrabold">{team1?.name ?? "A definir"}</span>
        <span className="text-4xl font-extrabold tabular-nums">
          {volley ? (team1?.sets_won ?? 0) : (team1?.score ?? 0)} x {volley ? (team2?.sets_won ?? 0) : (team2?.score ?? 0)}
        </span>
        <span className="truncate text-lg font-extrabold">{team2?.name ?? "A definir"}</span>
        <Avatar name={team2?.name} src={team2?.photo} />
      </div>
      <div className="flex items-center gap-3">
        <p className="type-small text-muted-foreground">{winner ? `Vencedora: ${winner.name}` : done ? "Sem vencedora definida" : "Partida em andamento"}</p>
        <Badge variant={done ? "neutral" : "success"}>{done ? "Encerrada" : match.status === "IN_PROGRESS" ? "Ao vivo" : "Agendada"}</Badge>
      </div>
    </section>
  )
}

function Row({ row, selected, linked, onSelect }: { row: EventListRow; selected: boolean; linked: boolean; onSelect: () => void }) {
  const type = EVENT_TYPES[row.eventType]
  const Icon = type.icon
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={cn(
          "flex min-h-16 w-full items-center gap-4 rounded-xl px-4 py-2.5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
          selected && "bg-muted ring-2 ring-border-strong",
          linked && "bg-warning-soft",
        )}
      >
        <span className="w-9 text-sm font-bold text-muted-foreground tabular-nums">{row.minute}</span>
        <Icon className={cn("size-5 shrink-0", type.className)} aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-bold">{row.sentence}</span>
          {row.team && <span className="type-small text-muted-foreground">{row.team}</span>}
        </span>
        {linked && <span className="type-small font-bold text-warning">apaga junto</span>}
        {!row.correctable && <span className="type-small text-faint">não pode ser apagado</span>}
      </button>
    </li>
  )
}

function Score({ label, before, after }: { label: string; before: [number, number]; after: [number, number] }) {
  return (
    <div className="flex items-center justify-between gap-4 text-lg font-extrabold tabular-nums">
      <span className="text-sm font-bold text-muted-foreground">{label}</span>
      <span>
        {before.join(" x ")} <span className="text-faint">→</span> {after.join(" x ")}
      </span>
    </div>
  )
}

function tag(impact: Delete) {
  if (impact.winner?.changes) return "MUDA O VENCEDOR"
  if (impact.linked.length > 0) return "CARTÕES LIGADOS"
  if (impact.setReopens) return "SET JÁ FECHADO"
  return "LANCE SELECIONADO"
}

type PanelProps = {
  match: MatchDetail
  impact: EventImpact
  busy: boolean
  error: string | null
  onDelete: () => void
}

function ImpactPanel({ match, impact, busy, error, onDelete }: PanelProps) {
  const row = eventRow(match, impact.event.event_id)
  const type = EVENT_TYPES[impact.event.event_type]
  if (impact.kind === "blocked") {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-xs font-extrabold tracking-widest text-faint">LANCE SELECIONADO</p>
        <h2 className="type-title">{type?.label}</h2>
        <p className="text-muted-foreground">Início e fim de tempo não podem ser apagados. Eles marcam o relógio da partida; sem eles os minutos dos lances perdem o sentido.</p>
        <p className="type-small text-muted-foreground">Se o tempo foi marcado na hora errada, corrija os lances que ficaram no tempo errado.</p>
      </div>
    )
  }
  const noun = row?.noun ?? "lance"
  const title = `Apagar ${noun}${row?.who ? ` de ${row.who}` : ""} (${minuteLabel(impact.event.clock_seconds)})?`
  return (
    <div className="flex flex-col gap-4">
      <p className={cn("text-xs font-extrabold tracking-widest", impact.winner?.changes ? "text-danger-text" : "text-faint")}>{tag(impact)}</p>
      <h2 className="type-title">{title}</h2>
      {row?.team && <p className="text-muted-foreground">{row.team}</p>}

      {impact.linked.length > 0 && (
        <ul className="flex flex-col gap-2 rounded-2xl bg-muted p-4">
          <li className="flex justify-between gap-3">
            <span className="font-bold">{type.label} ({minuteLabel(impact.event.clock_seconds)})</span>
            <span className="text-danger-text">apaga</span>
          </li>
          {impact.linked.map((e) => (
            <li key={e.event_id} className="flex justify-between gap-3">
              <span className="font-bold">{EVENT_TYPES[e.event_type]?.label} ({minuteLabel(e.clock_seconds)})</span>
              <span className="text-warning">apaga junto</span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2.5 rounded-2xl bg-muted p-4">
        {impact.scoring ? <Score {...impact.scoring} /> : <p className="text-sm text-muted-foreground">O placar não muda.</p>}
        {impact.winner && (
          <p className="flex justify-between gap-3 text-sm">
            <span className="font-bold text-muted-foreground">Vencedora</span>
            <span className={cn("font-extrabold", impact.winner.changes && "text-danger-text")}>
              {impact.winner.changes ? `${impact.winner.before ?? "indefinida"} → ${impact.winner.after ?? "indefinida"}` : `${impact.winner.before ?? "indefinida"} (não muda)`}
            </span>
          </p>
        )}
        {impact.setReopens && <p className="text-sm text-muted-foreground">Situação do set: deixa de estar fechado. O jogo seguiu depois dele, então o set não reabre.</p>}
      </div>

      <p className="type-small text-muted-foreground">
        Quem segue o jogo vê &quot;{type.label} anulado&quot;. {match.status === "FINISHED" ? "Partida encerrada: a correção entra no histórico." : ""}
      </p>
      {impact.winner?.changes && <p className="type-small text-warning">O vencedor da partida não muda sozinho: depois de apagar, confira o chaveamento e avise a torcida.</p>}
      {error && <InlineError>{error}</InlineError>}
      <Button type="button" variant="danger" size="lg" disabled={busy} onClick={onDelete}>
        Apagar {noun}
      </Button>
    </div>
  )
}

function CorrectionAlert({ alert }: { alert: NonNullable<MatchDetail["correction_alert"]> }) {
  return (
    <Alert variant="warning">
      <TriangleAlert aria-hidden />
      <AlertTitle>
        Resultado corrigido: {alert.previous_score} → {alert.corrected_score}
        {alert.current_status ? ` (${alert.current_status.toLowerCase()})` : ""}
      </AlertTitle>
      <AlertDescription>
        {alert.note && <p>{alert.note}</p>}
        {alert.required_actions && alert.required_actions.length > 0 && (
          <ul className="list-disc pl-5">
            {alert.required_actions.map((action) => (
              <li key={action}>{action}</li>
            ))}
          </ul>
        )}
      </AlertDescription>
    </Alert>
  )
}

function Corrections({ match }: { match: MatchDetail }) {
  const correct = useCorrectEvent(match.match_id)
  const groups = eventGroups(match)
  const [selected, setSelected] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ text: string; alert: MatchDetail["correction_alert"] } | null>(null)

  const impact = selected ? eventImpact(match, selected) : null
  const linked = new Set(impact?.kind === "delete" ? impact.linked.map((e) => e.event_id) : [])

  const select = (id: string) => {
    setSelected(id)
    setError(null)
    setDone(null)
  }

  const remove = () => {
    if (!impact || impact.kind !== "delete") return
    const row = eventRow(match, impact.event.event_id)
    correct.mutate(impact.event.event_id, {
      onSuccess: (updated) => {
        setSelected(null)
        setError(null)
        setDone({ text: `${row ? row.noun[0].toUpperCase() + row.noun.slice(1) : "Lance"} apagado. Placar agora ${updated.team1?.score ?? 0} x ${updated.team2?.score ?? 0}.`, alert: updated.correction_alert })
      },
      onError: (e) => setError(parseMatchActionError(e)),
    })
  }

  if (groups.length === 0) return <EmptyState title="Nenhum lance nesta partida" description="Quando a mesa registrar gols, cartões ou pontos, eles aparecem aqui." />

  return (
    <div className="flex flex-col gap-6">
      <Summary match={match} />
      {done && (
        <div className="flex flex-col gap-3">
          <Alert variant="success" role="status">
            <AlertTitle>{done.text}</AlertTitle>
          </Alert>
          {done.alert && <CorrectionAlert alert={done.alert} />}
        </div>
      )}
      <div className="grid gap-6 side:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="flex min-w-0 flex-col gap-4" aria-label="Lances da partida">
          <Tabs defaultValue={groups.at(-1)?.key} className="flex flex-col gap-4">
            <TabsList>
              {groups.map((group) => (
                <TabsTrigger key={group.key} value={group.key}>
                  {group.label}
                </TabsTrigger>
              ))}
            </TabsList>
            <p className="type-small text-muted-foreground">Clique num lance para ver o impacto antes de apagar</p>
            {groups.map((group) => {
              const all = expanded[group.key]
              const rows = all ? group.rows : group.rows.slice(0, PAGE_LIMIT)
              return (
                <TabsContent key={group.key} value={group.key} className="flex flex-col gap-1">
                  <ul className="flex flex-col gap-1">
                    {rows.map((row) => (
                      <Row key={row.id} row={row} selected={selected === row.id} linked={linked.has(row.id)} onSelect={() => select(row.id)} />
                    ))}
                  </ul>
                  {!all && group.rows.length > PAGE_LIMIT && (
                    <Button type="button" variant="ghost" className="self-start" onClick={() => setExpanded((s) => ({ ...s, [group.key]: true }))}>
                      Mostrar mais {group.rows.length - PAGE_LIMIT} lances do {group.label}
                    </Button>
                  )}
                </TabsContent>
              )
            })}
          </Tabs>
        </section>
        <aside className="h-fit rounded-3xl bg-card p-6 side:sticky side:top-8" aria-label="Lance selecionado" aria-live="polite">
          {impact ? <ImpactPanel match={match} impact={impact} busy={correct.isPending} error={error} onDelete={remove} /> : <p className="text-muted-foreground">Escolha um lance da lista para ver o que muda no placar antes de apagar.</p>}
        </aside>
      </div>
    </div>
  )
}

function CorrectionsSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">Carregando os lances</span>
      <Skeleton className="h-24 rounded-3xl" />
      <Skeleton className="h-96 rounded-3xl" />
    </div>
  )
}

/** Tela `/partidas/:id/corrigir`: linha do tempo à esquerda e, à direita, o impacto antes de apagar um lance. */
export function MatchCorrectionsView({ id }: { id: string }) {
  const query = useMatch(id)
  const match = query.data
  return (
    <Page
      title="Corrigir lances"
      backAbove
      back={{ label: "Hoje", href: href("monitorMatches") }}
      subtitle={match ? `${consoleTitle(match)}. Tudo fica no histórico, com quem mudou e por quê.` : undefined}
    >
      {query.isPending ? (
        <CorrectionsSkeleton />
      ) : query.isError && !match ? (
        <ErrorState title="Não foi possível carregar a partida" description="Tente de novo em instantes." onRetry={() => void query.refetch()} />
      ) : !match ? (
        <EmptyState title="Partida não encontrada" description="Confira o endereço ou volte ao Hoje." />
      ) : match.status === "SCHEDULED" ? (
        <EmptyState title="Esta partida ainda não começou" description="Só dá para corrigir lances de partidas em andamento ou encerradas." />
      ) : (
        <Corrections match={match} />
      )}
    </Page>
  )
}

