import { Plus } from "lucide-react"
import { Avatar } from "@/shared/components/ui/avatar"
import { Button } from "@/shared/components/ui/button"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { MatchTeam } from "../types/match"
import { ConsoleCard, Kbd } from "./console-parts"

type Props = {
  team: MatchTeam
  score: number
  /** Cartões amarelos do time, no canto do cabeçalho. */
  yellows: number
  action: string
  shortcut: "1" | "2"
  disabled?: boolean
  onScore: () => void
}

/** Painel de um time: nome, placar enorme e o botão grande de Gol (ou Ponto). */
export function ConsoleTeamPanel({ team, score, yellows, action, shortcut, disabled, onScore }: Props) {
  return (
    <ConsoleCard className="flex min-w-0 flex-1 flex-col gap-4 p-6">
      <div className="flex items-center gap-3">
        <Avatar name={team.name} src={resolvePhotoSrc(team.photo)} />
        <h2 className="flex-1 truncate text-[1.375rem] font-extrabold">{team.name}</h2>
        {yellows > 0 && (
          <span className="inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground">
            <span aria-hidden className="h-3.5 w-2.5 rounded-xs bg-card-yellow" />
            <span className="sr-only">Amarelos:</span>
            {yellows}
          </span>
        )}
      </div>
      <p className="py-2 text-center text-8xl leading-none font-extrabold tracking-tighter tabular-nums rail:text-[10.5rem] rail:leading-[9.4rem]">
        <span className="sr-only">Placar de {team.name}: </span>
        {score}
      </p>
      <Button type="button" variant="secondary" size="lg" className="h-16 gap-2.5 rounded-2xl text-xl font-extrabold" disabled={disabled} onClick={onScore} aria-label={`${action} da ${team.name}`}>
        <Plus className="size-6" aria-hidden />
        {action} <Kbd>{shortcut}</Kbd>
      </Button>
    </ConsoleCard>
  )
}
