"use client"

import Link from "next/link"
import { format, isValid, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import { EllipsisVertical, ListChecks } from "lucide-react"
import type { RealtimeStatus } from "@/core/realtime/types"
import { href } from "@/core/routes/route-registry"
import { BackLink } from "@/shared/components/page"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover"
import type { MatchDetail } from "../types/match"
import { roundLabel, stageLabel } from "../utils/match-card"
import { ConnectionBadge } from "./console-parts"

export function consoleTitle(match: MatchDetail) {
  return [roundLabel(match) ?? stageLabel(match), match.modality_name].filter(Boolean).join(", ")
}

function when(iso: string | null) {
  const date = iso ? parseISO(iso) : null
  return date && isValid(date) ? `${format(date, "EEEE", { locale: ptBR }).slice(0, 3)} ${format(date, "d MMM, HH:mm", { locale: ptBR })}` : null
}

type Props = { match: MatchDetail; connection: RealtimeStatus; online: boolean }

/** Barra de cima da mesa: sair, qual jogo é, conexão e o menu com a correção de lances. */
export function ConsoleHeader({ match, connection, online }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <BackLink label="Sair da mesa" href={href("monitorMatches")} />
      <div className="order-last flex w-full flex-col items-center gap-0.5 text-center rail:order-none rail:w-auto">
        <h1 className="text-[1.0625rem] font-extrabold">{consoleTitle(match)}</h1>
        {when(match.scheduled_date) && <p className="type-small text-muted-foreground">{when(match.scheduled_date)}</p>}
      </div>
      <div className="flex items-center gap-2.5">
        <ConnectionBadge status={connection} online={online} />
        <span className="rounded-md bg-warning-soft px-2.5 py-1 text-xs font-extrabold tracking-wider text-warning">MESA</span>
        <Popover>
          <PopoverTrigger aria-label="Mais opções" className="grid size-10 place-items-center rounded-full bg-muted outline-none hover:bg-selected focus-visible:ring-3 focus-visible:ring-ring">
            <EllipsisVertical className="size-5" aria-hidden />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-60 p-2">
            <Link href={href("matchCorrections", { id: match.match_id })} className="flex h-11 items-center gap-3 rounded-md px-3 font-bold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
              <ListChecks className="size-5 text-faint" aria-hidden />
              Corrigir lances
            </Link>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  )
}
