"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Undo2 } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { pageClass } from "@/shared/components/page"
import { EmptyState, ErrorState, InlineError, useOnline } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { useCorrectEvent } from "../hooks/use-correct-event"
import { useMatch } from "../hooks/use-match"
import { useMatchAction } from "../hooks/use-match-action"
import { useMatchLive } from "../hooks/use-match-live"
import { usePenaltyKick } from "../hooks/use-penalty-kick"
import { useRegisterEvent } from "../hooks/use-register-event"
import { useStartMatch } from "../hooks/use-start-match"
import type { MatchAction, MatchDetail, MatchEventAction } from "../types/match"
import { scoreActionLabel, isVolleyMatch } from "../utils/match-card"
import { consolePhase, isLastPeriod, needsTieBreak, teamCards } from "../utils/match-console"
import { matchWinner } from "../utils/match-sets"
import { hasShootout } from "../utils/match-penalties"
import { lastCorrectableEvent, isPeriodEnded, registeredEventId } from "../utils/match-timeline"
import { parseMatchActionError } from "../utils/match-action-error"
import { parseRegisterEventError } from "../utils/register-event-error"
import { parseStartError, type StartFailure } from "../utils/start-match-error"
import { ConsoleClockBar } from "./console-clock-bar"
import { FinishDialog, TieDialog, UndoDialog } from "./console-dialogs"
import { ConsoleHeader } from "./console-header"
import { ConsolePlayerDialog, type PickIntent } from "./console-player-dialog"
import { ConsolePre } from "./console-pre"
import { RecentEvents } from "./console-recent-events"
import { ConsoleStatus, ShortcutList } from "./console-side"
import { ConsoleBreak, ConsoleDone, ConsoleSets, ConsoleShootout } from "./console-states"
import { ConsoleTeamPanel } from "./console-team-panel"

type DialogName = "finish" | "tie" | "undo" | null

/** Aviso com "Desfazer" que fica na tela por alguns segundos depois de cada lance. */
type Toast = { id: number; eventId?: string; text: string; until: number }
const UNDO_WINDOW_MS = 5000

function ConsoleSkeleton() {
  return (
    <div role="status" aria-busy="true" className={pageClass}>
      <span className="sr-only">Carregando a mesa</span>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-28 w-full rounded-3xl" />
      <div className="grid gap-5 rail:grid-cols-2">
        <Skeleton className="h-96 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    </div>
  )
}

function UndoToast({ toast, busy, onUndo }: { toast: Toast; busy: boolean; onUndo?: () => void }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  const left = Math.max(0, Math.ceil((toast.until - now) / 1000))
  if (left === 0) return null
  return (
    <div role="status" className="fixed inset-x-4 bottom-20 z-30 mx-auto flex max-w-lg items-center gap-4 rounded-2xl border border-border-strong bg-popover px-5 py-3.5 shadow-lg rail:bottom-8">
      <span className="min-w-0 flex-1 font-bold">{toast.text}</span>
      {onUndo && (
        <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={onUndo}>
          <Undo2 aria-hidden />
          Desfazer {left} s
        </Button>
      )}
    </div>
  )
}

function Console({ match }: { match: MatchDetail }) {
  const id = match.match_id
  const online = useOnline()
  const connection = useMatchLive(id, match.status !== "FINISHED")

  const start = useStartMatch()
  const register = useRegisterEvent(id)
  const kick = usePenaltyKick(id)
  const action = useMatchAction(id)
  const correct = useCorrectEvent(id)

  const [intent, setIntent] = useState<PickIntent | null>(null)
  const [dialog, setDialog] = useState<DialogName>(null)
  const [undoId, setUndoId] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [startError, setStartError] = useState<StartFailure | null>(null)

  const phase = consolePhase(match)
  const volley = isVolleyMatch(match)
  const { team1, team2 } = match
  const busy = register.isPending || action.isPending || kick.isPending || correct.isPending
  const lastEvent = useMemo(() => lastCorrectableEvent(match.timeline), [match.timeline])
  const finishReady = volley ? !!matchWinner(match) : hasShootout(match) || (isLastPeriod(match) && !needsTieBreak(match))
  const label = scoreActionLabel(match)
  const modalOpen = intent !== null || dialog !== null

  const run = (name: MatchAction) => {
    setError(null)
    action.mutate(name, { onError: (e) => setError(parseMatchActionError(e)) })
  }

  const runAll = async (names: MatchAction[]) => {
    setError(null)
    try {
      for (const name of names) await action.mutateAsync(name)
      return true
    } catch (e) {
      setError(parseMatchActionError(e))
      return false
    }
  }

  const endPeriodFirst = (names: MatchAction[]) => (!volley && !isPeriodEnded(match.timeline) ? (["period/end", ...names] as MatchAction[]) : names)

  const startMatch = () => {
    setStartError(null)
    start.mutate(id, { onError: (e) => setStartError(parseStartError(e)) })
  }

  const submitEvent = (event: MatchEventAction) => {
    setError(null)
    const players = [...match.team1_players, ...match.team2_players]
    const who = players.find((p) => p.user_id === event.player_id)?.name ?? ""
    const kind = event.kind === "GOAL" ? label : event.kind === "YELLOW" ? "Amarelo" : "Vermelho"
    register.mutate(event, {
      onSuccess: (updated) =>
        setToast({
          id: Date.now(),
          eventId: registeredEventId(match.timeline, updated.timeline, event),
          text: `${kind} ${event.kind === "GOAL" ? "de" : "para"} ${who}, ${updated.team1?.score ?? 0} x ${updated.team2?.score ?? 0}`,
          until: Date.now() + UNDO_WINDOW_MS,
        }),
      onError: (e) => setError(parseRegisterEventError(e)),
    })
  }

  const undo = (eventId: string) => {
    setError(null)
    correct.mutate(eventId, {
      onSuccess: () => {
        setToast(null)
        setDialog(null)
      },
      onError: (e) => setError(parseMatchActionError(e)),
    })
  }

  const endPeriodOrFinish = () => {
    if (needsTieBreak(match)) setDialog("tie")
    else if (finishReady) setDialog("finish")
    else run("period/end")
  }

  const toggleClock = () => run(match.clock_running ? "clock/pause" : "clock/resume")

  useEffect(() => {
    if (phase !== "live" && phase !== "break") return
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (modalOpen || target.closest("input, textarea, select, [role=dialog]")) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault()
        if (lastEvent) {
          setError(null)
          setUndoId(lastEvent.event_id)
          setDialog("undo")
        }
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const key = event.key.toLowerCase()
      const space = key === " " && (phase === "break" || (!volley && !target.closest("button, a")))
      if (space) event.preventDefault()
      if (event.repeat) return
      if (phase === "break") {
        if (space && !busy) run("period/start")
        return
      }
      if (key === "1" || key === "2") setIntent({ kind: "score", side: key === "1" ? 0 : 1 })
      else if (key === "c" && !volley) setIntent({ kind: "card", side: null })
      else if (key === "f" && !volley && !busy) endPeriodOrFinish()
      else if (space && !busy) toggleClock()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  if (!team1 || !team2) {
    return (
      <div className={pageClass}>
        <EmptyState title="Esta partida ainda não tem os dois times" description="A mesa abre quando as duas equipes estiverem definidas no chaveamento." />
      </div>
    )
  }

  const pending = register.isPending && register.variables ? { sentence: `${label} registrado, enviando` } : null
  const shortcuts =
    phase === "break"
      ? [{ keys: ["Espaço"], label: "começar o próximo tempo" }]
      : volley
        ? [{ keys: ["1", "2"], label: "ponto" }, { keys: ["Ctrl", "Z"], label: "desfazer" }]
        : [
            { keys: ["1", "2"], label: "gol" },
            { keys: ["C"], label: "cartão" },
            { keys: ["F"], label: "fim do tempo" },
            { keys: ["Espaço"], label: "pausa" },
            { keys: ["Ctrl", "Z"], label: "desfazer" },
          ]

  return (
    <div className={pageClass}>
      <ConsoleHeader match={match} connection={connection} online={online} />
      {error && dialog === null && <InlineError>{error}</InlineError>}

      {phase === "pre" && (
        <>
          {startError && (
            <InlineError>
              {startError.message}{" "}
              {startError.ongoingMatchId && (
                <Link href={href("matchConsole", { id: startError.ongoingMatchId })} className="font-bold underline">
                  Voltar para aquela mesa
                </Link>
              )}
            </InlineError>
          )}
          <ConsolePre match={match} busy={start.isPending} onStart={startMatch} />
        </>
      )}

      {phase === "finished" && <ConsoleDone match={match} />}

      {phase !== "pre" && phase !== "finished" && (
        <div className="flex flex-col gap-6 side:flex-row side:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            {phase === "break" && <ConsoleBreak match={match} busy={busy} onStartPeriod={() => run("period/start")} />}
            {phase === "shootout" && <ConsoleShootout match={match} busy={busy} onKick={(team_id, result) => kick.mutate({ team_id, result }, { onError: (e) => setError(parseMatchActionError(e)) })} onEnd={() => void runAll(["penalty-shootout/end"])} />}
            {phase === "live" && (
              <>
                {volley ? (
                  <ConsoleSets match={match} busy={busy} onEndSet={() => run("set/end")} />
                ) : (
                  <ConsoleClockBar match={match} busy={busy} finishes={finishReady} onToggleClock={toggleClock} onCard={() => setIntent({ kind: "card", side: null })} onEndPeriod={endPeriodOrFinish} />
                )}
                <div className="flex flex-col gap-5 rail:flex-row">
                  <ConsoleTeamPanel team={team1} score={team1.score} yellows={teamCards(match, team1.team_id)} action={label} shortcut="1" disabled={busy} onScore={() => setIntent({ kind: "score", side: 0 })} />
                  <ConsoleTeamPanel team={team2} score={team2.score} yellows={teamCards(match, team2.team_id)} action={label} shortcut="2" disabled={busy} onScore={() => setIntent({ kind: "score", side: 1 })} />
                </div>
                {volley && finishReady && (
                  <Button type="button" size="lg" className="h-14" onClick={() => setDialog("finish")}>
                    Encerrar a partida
                  </Button>
                )}
              </>
            )}
          </div>
          <aside className="flex flex-col gap-4 side:w-85 side:shrink-0" aria-label="Lances e atalhos">
            <RecentEvents match={match} pending={pending} />
            <ConsoleStatus status={connection} online={online} />
            <ShortcutList shortcuts={shortcuts} />
          </aside>
        </div>
      )}

      <ConsolePlayerDialog match={match} intent={intent} onClose={() => setIntent(null)} onSubmit={submitEvent} />

      <FinishDialog
        match={match}
        open={dialog === "finish"}
        busy={action.isPending}
        error={error}
        onClose={() => setDialog(null)}
        onFinish={async () => {
          if (await runAll(endPeriodFirst(["finish"]))) setDialog(null)
        }}
      />
      <TieDialog
        match={match}
        open={dialog === "tie"}
        busy={action.isPending}
        error={error}
        onClose={() => setDialog(null)}
        onShootout={async () => {
          if (await runAll(endPeriodFirst(["penalty-shootout/start"]))) setDialog(null)
        }}
        onOvertime={async () => {
          if (await runAll(endPeriodFirst([]))) setDialog(null)
        }}
      />
      <UndoDialog match={match} eventId={dialog === "undo" ? undoId : null} busy={correct.isPending} error={error} onClose={() => setDialog(null)} onConfirm={() => undoId && undo(undoId)} />

      {toast && <UndoToast key={toast.id} toast={toast} busy={correct.isPending} onUndo={toast.eventId ? () => undo(toast.eventId!) : undefined} />}
    </div>
  )
}

/** Tela `/partidas/:id/mesa`: o console do monitor para iniciar, lançar eventos e encerrar a partida. */
export function MatchConsoleView({ id }: { id: string }) {
  const query = useMatch(id)
  if (query.isPending) return <ConsoleSkeleton />
  if (query.isError && !query.data) return <ErrorState title="Não foi possível carregar a partida" description="Tente de novo em instantes." onRetry={() => void query.refetch()} />
  if (!query.data) return <EmptyState title="Partida não encontrada" description="Confira o endereço ou volte ao Hoje." />
  return <Console match={query.data} />
}
