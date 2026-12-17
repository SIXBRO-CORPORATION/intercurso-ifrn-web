import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Avatar } from "@/shared/components/ui/avatar"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { MatchTeam } from "../types/match"

type Size = "lg" | "xl"

function Team({ team, size, lost, children }: { team: MatchTeam | null; size: Size; lost?: boolean; children?: ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col items-center gap-3 text-center", lost && "opacity-55")}>
      <Avatar size={size} name={team?.name} src={resolvePhotoSrc(team?.photo)} className={cn(!team && "bg-transparent border-2 border-dashed border-border-strong text-faint")} />
      <p className={cn("w-full font-extrabold wrap-break-word hyphens-auto", size === "xl" ? "text-[0.8125rem] leading-5 md:text-[1.625rem] md:leading-8" : "type-h3", !team && "text-faint")}>
        {team?.name ?? "A definir"}
      </p>
      {children}
    </div>
  )
}

type Props = {
  team1: MatchTeam | null
  team2: MatchTeam | null
  size?: Size
  loserId?: string
  /** Detalhe abaixo do nome de cada equipe (ex.: sets ganhos). */
  detail?: (team: MatchTeam) => ReactNode
  children: ReactNode
}

/** Duas equipes e, no meio, o que a tela quiser mostrar (placar, relógio, status). */
export function Scoreboard({ team1, team2, size = "lg", loserId, detail, children }: Props) {
  const side = (team: MatchTeam | null) => (
    <Team team={team} size={size} lost={!!team && team.team_id === loserId}>
      {team && detail?.(team)}
    </Team>
  )
  return (
    <div className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2", size === "xl" ? "md:gap-8" : "md:gap-6")}>
      {side(team1)}
      <div className="flex flex-col items-center gap-3 text-center">{children}</div>
      {side(team2)}
    </div>
  )
}

/** Placar "2 x 1" com o "x" menor e apagado. `muted` apaga o lado que perdeu. */
export function ScoreText({ score, muted, label = "Placar", className }: { score: [ReactNode, ReactNode]; muted?: 0 | 1; label?: string; className?: string }) {
  return (
    <p className={cn("type-score flex items-center gap-[0.2em]", className)}>
      <span className="sr-only">{label} </span>
      <span className={cn(muted === 0 && "text-faint")}>{score[0]}</span>{" "}
      <span className="text-[0.46em] leading-none text-faint">x</span>{" "}
      <span className={cn(muted === 1 && "text-faint")}>{score[1]}</span>
    </p>
  )
}
