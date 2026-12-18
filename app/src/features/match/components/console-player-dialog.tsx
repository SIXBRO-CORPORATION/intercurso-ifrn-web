"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import type { MatchDetail, MatchEventKind, MatchTeam } from "../types/match"
import { scoreActionLabel } from "../utils/match-card"
import { rosterWithCards, type RosterEntry } from "../utils/match-console"
import { Kbd } from "./console-parts"

type Side = 0 | 1

/** O que a mesa está pedindo: quem marcou, ou cartão (time, atleta e tipo). */
export type PickIntent = { kind: "score"; side: Side } | { kind: "card"; side: Side | null }

type Props = {
  match: MatchDetail
  intent: PickIntent | null
  onClose: () => void
  onSubmit: (action: { kind: MatchEventKind; team_id: string; player_id: string }) => void
}

function teamOf(match: MatchDetail, side: Side) {
  return (side === 0 ? match.team1 : match.team2) as MatchTeam
}

function rosterOf(match: MatchDetail, side: Side) {
  return rosterWithCards(side === 0 ? match.team1_players : match.team2_players, match.timeline)
}

function RosterList({ roster, onPick, showCards }: { roster: RosterEntry[]; onPick: (entry: RosterEntry) => void; showCards?: boolean }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {roster.map((entry, index) => (
        <li key={entry.id}>
          <button
            type="button"
            disabled={entry.expelled}
            onClick={() => onPick(entry)}
            className={cn(
              "flex h-14 w-full items-center gap-3 rounded-xl bg-muted px-3.5 text-left font-bold outline-none hover:bg-selected focus-visible:ring-3 focus-visible:ring-ring",
              entry.expelled && "pointer-events-none opacity-45",
            )}
          >
            <Kbd className="size-7">{index + 1}</Kbd>
            <span className="min-w-0 flex-1 truncate">{entry.name}</span>
            {showCards && entry.yellow > 0 && <span aria-label="Tem cartão amarelo" className="h-3.5 w-2.5 rounded-xs bg-card-yellow" />}
            {entry.expelled && <span className="type-small text-danger-text">Expulsa</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

function Footnote({ roster, showCards }: { roster: RosterEntry[]; showCards?: boolean }) {
  const yellow = showCards ? roster.find((e) => e.yellow > 0 && !e.expelled) : null
  const expelled = roster.find((e) => e.expelled)
  if (!yellow && !expelled) return null
  const first = (name: string) => name.split(/\s+/)[0]
  return (
    <p className="type-small text-muted-foreground">
      {yellow && `${first(yellow.name)} já tem amarelo: um segundo vira expulsão. `}
      {expelled && `${first(expelled.name)} foi expulsa e não recebe lances.`}
    </p>
  )
}

/** Gol/ponto: escolhe a atleta. Cartão: escolhe o time, a atleta e depois amarelo ou vermelho. */
export function ConsolePlayerDialog({ match, intent, onClose, onSubmit }: Props) {
  const [picked, setPicked] = useState<{ side: Side; entry: RosterEntry } | null>(null)
  const [cardSide, setCardSide] = useState<Side | null>(null)

  const close = () => {
    setPicked(null)
    setCardSide(null)
    onClose()
  }

  if (!intent) return <Dialog open={false} />
  const card = intent.kind === "card"
  const side = card ? (intent.side ?? cardSide) : intent.side
  const team = side == null ? null : teamOf(match, side)
  const roster = side == null ? [] : rosterOf(match, side)

  const onKeyDown = (event: React.KeyboardEvent) => {
    // Enter segurado repetiria o clique no botão focado.
    if (event.repeat && event.key === "Enter") event.preventDefault()
    const index = Number(event.key) - 1
    if (event.repeat || !Number.isInteger(index) || index < 0) return
    if (side == null) {
      if (index < 2) setCardSide(index as Side)
      return
    }
    const entry = roster[index]
    if (!entry || entry.expelled || picked) return
    pick(entry)
  }

  function pick(entry: RosterEntry) {
    if (!team || side == null) return
    if (card) setPicked({ side, entry })
    else {
      onSubmit({ kind: "GOAL", team_id: team.team_id, player_id: entry.id })
      close()
    }
  }

  const submitCard = (kind: "YELLOW" | "RED") => {
    if (!picked) return
    onSubmit({ kind, team_id: teamOf(match, picked.side).team_id, player_id: picked.entry.id })
    close()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent layout="form" onKeyDown={onKeyDown} className="max-w-[40rem]">
        {picked ? (
          <>
            <DialogTitle>Amarelo ou vermelho?</DialogTitle>
            <DialogDescription>
              {picked.entry.name}, {teamOf(match, picked.side).name}.
              {picked.entry.yellow > 0 && " Já tem amarelo: um segundo vira expulsão."}
            </DialogDescription>
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant="secondary" size="lg" className="h-16 gap-2.5" onClick={() => submitCard("YELLOW")}>
                <span aria-hidden className="h-4.5 w-3.5 rounded-xs bg-card-yellow" />
                Amarelo
              </Button>
              <Button type="button" variant="secondary" size="lg" className="h-16 gap-2.5" onClick={() => submitCard("RED")}>
                <span aria-hidden className="h-4.5 w-3.5 rounded-xs bg-card-red" />
                Vermelho
              </Button>
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setPicked(null)}>
                Voltar
              </Button>
            </DialogFooter>
          </>
        ) : side == null ? (
          <>
            <DialogTitle>Cartão para qual time?</DialogTitle>
            <DialogDescription>Escolha o time e depois a atleta.</DialogDescription>
            <div className="grid grid-cols-2 gap-3">
              {([0, 1] as const).map((s) => (
                <Button key={s} type="button" variant="secondary" size="lg" className="h-16 min-w-0 gap-2.5" onClick={() => setCardSide(s)}>
                  <Kbd>{s + 1}</Kbd>
                  <span className="truncate">{teamOf(match, s).name}</span>
                </Button>
              ))}
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={close}>
                Cancelar <Kbd>Esc</Kbd>
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogTitle>{card ? `Cartão para a ${team?.name}. Quem?` : `${scoreActionLabel(match)} da ${team?.name}. Quem marcou?`}</DialogTitle>
            <DialogDescription>{card ? "Amarelo ou vermelho na próxima etapa." : "Clique na atleta ou digite o número."}</DialogDescription>
            {roster.length === 0 ? <p className="text-muted-foreground">Este time não tem atletas na escalação.</p> : <RosterList roster={roster} onPick={pick} showCards={card} />}
            <Footnote roster={roster} showCards={card} />
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={close}>
                Cancelar <Kbd>Esc</Kbd>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
