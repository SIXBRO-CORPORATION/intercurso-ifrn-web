"use client"

import { Check } from "lucide-react"
import { Avatar } from "@/shared/components/ui/avatar"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { MatchDetail, MatchTeam } from "../types/match"
import { ConsoleCard, Kbd, SectionLabel } from "./console-parts"
import { HoldButton } from "./hold-button"

function Squad({ team, players }: { team: MatchTeam; players: MatchDetail["team1_players"] }) {
  return (
    <ConsoleCard className="flex min-w-0 flex-1 flex-col gap-3 p-5">
      <div className="flex items-center gap-3">
        <Avatar name={team.name} src={resolvePhotoSrc(team.photo)} />
        <div className="min-w-0">
          <h2 className="truncate text-[1.375rem] font-extrabold">{team.name}</h2>
          <p className="type-small text-muted-foreground">{players.length} {players.length === 1 ? "atleta" : "atletas"}</p>
        </div>
      </div>
      <ul className="flex flex-col">
        {players.map((player) => (
          <li key={player.user_id} className="flex min-h-9 items-center gap-3 border-t border-border first:border-t-0">
            <Avatar size="xs" name={player.name} />
            <span className="font-bold">{player.name}</span>
          </li>
        ))}
      </ul>
    </ConsoleCard>
  )
}

function rules(match: MatchDetail) {
  const config = match.modality_configuration
  if (config?.score_type === "SETS" || config?.sets_to_win) return `Vence quem fizer ${config.sets_to_win ?? 2} sets`
  const periods = config?.num_periods
  const minutes = config?.period_duration_minutes
  const score = config?.score_type === "POINTS" ? "pontos" : "gols"
  return [periods && minutes ? `1º tempo, ${periods} de ${minutes} min` : "1º tempo", `placar em ${score}`].join(", ")
}

type Props = { match: MatchDetail; busy: boolean; error?: string | null; onStart: () => void }

/** Antes do apito: confere os elencos e só começa segurando o botão. */
export function ConsolePre({ match, busy, error, onStart }: Props) {
  const { team1, team2 } = match
  return (
    <div className="flex flex-col gap-4">
      <ConsoleCard className="flex flex-wrap items-center gap-x-6 gap-y-2 px-7 py-4">
        <p className="text-7xl leading-[4.5rem] font-extrabold tracking-tight tabular-nums">00:00</p>
        <p className="text-sm font-semibold text-muted-foreground">{rules(match)}</p>
      </ConsoleCard>
      <div className="flex flex-col gap-5 rail:flex-row">
        {team1 && <Squad team={team1} players={match.team1_players} />}
        {team2 && <Squad team={team2} players={match.team2_players} />}
      </div>
      <ConsoleCard className="flex flex-col gap-3 p-5" aria-labelledby="start-title">
        <span id="start-title"><SectionLabel>QUANDO O ÁRBITRO APITAR</SectionLabel></span>
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-danger-text">{error}</p>}
        <HoldButton hotkey="Space" disabled={busy || !team1 || !team2} onComplete={onStart}>
          Segure para começar
        </HoldButton>
        <p className="type-small text-center text-muted-foreground">
          Segure o botão ou <Kbd>Espaço</Kbd> até encher
        </p>
        <p className="type-small flex items-start gap-2 text-muted-foreground">
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden />O relógio começa no apito. Ao soltar, a partida fica ao vivo e quem segue o jogo recebe &quot;Partida começou!&quot;.
        </p>
        <p className="type-small hidden text-faint">Sair daqui não muda nada: a partida continua marcada para o horário combinado.</p>
      </ConsoleCard>
    </div>
  )
}
