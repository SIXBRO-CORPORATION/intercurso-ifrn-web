import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Season } from "../schemas/season-schema"
import { getSeasonPhases } from "../utils/season-overview"

type Props = { season: Pick<Season, "status" | "registration_start_date" | "registration_end_date"> }

/** Linha do tempo das cinco fases, com a atual em destaque ("AGORA"). */
export function SeasonPhases({ season }: Props) {
  const phases = getSeasonPhases(season)
  return (
    <ol aria-label="Fases da temporada" className="flex overflow-x-auto rounded-2xl bg-card px-7 pt-7 pb-6">
      {phases.map((phase, index) => {
        const last = index === phases.length - 1
        return (
          <li key={phase.status} aria-current={phase.state === "current" ? "step" : undefined} className="flex min-w-32 flex-1 basis-0 flex-col gap-3.5">
            <span className="flex items-center gap-2.5">
              {phase.state === "done" ? (
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-background">
                  <Check className="size-4" strokeWidth={3} aria-hidden />
                </span>
              ) : phase.state === "current" ? (
                <span className="grid size-7 shrink-0 place-items-center rounded-full border-3 border-warning bg-warning-soft">
                  <span className="size-2.5 rounded-full bg-warning" />
                </span>
              ) : (
                <span className="size-7 shrink-0 rounded-full border-2 border-border-strong" />
              )}
              {!last && <span className={cn("h-0.5 flex-1", phase.state === "done" ? "bg-foreground" : "bg-border-strong")} />}
            </span>
            <span className="flex flex-col gap-1 pr-3">
              <span className={cn("flex items-center gap-2 text-base font-extrabold", phase.state === "next" && "text-muted-foreground")}>
                {phase.label}
                {phase.state === "current" && (
                  <span className="rounded-xs bg-warning-soft px-[7px] py-px text-[0.6875rem] font-extrabold text-warning">AGORA</span>
                )}
              </span>
              {phase.detail && <span className={cn("type-small", phase.state === "next" ? "text-faint" : "text-muted-foreground")}>{phase.detail}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
