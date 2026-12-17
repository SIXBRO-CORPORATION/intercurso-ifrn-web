"use client"

import { addDays, format } from "date-fns"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { parseIsoDate, toIsoDate } from "@/lib/iso-date"
import { cn } from "@/lib/utils"
import { Button } from "@/shared/components/ui/button"
import { dayTitle, weekdayName } from "../utils/match-day"

type Props = {
  days: string[]
  selected: string
  today: string
  /** Dias com partida. Enquanto não chega, nenhum dia é bloqueado. */
  busy?: Set<string>
  onSelect: (day: string) => void
}

export function WeekStrip({ days, selected, today, busy, onSelect }: Props) {
  const shift = (amount: number) => onSelect(toIsoDate(addDays(parseIsoDate(selected)!, amount)))

  return (
    <div className="flex items-center gap-1 sm:gap-3">
      <Button type="button" variant="secondary" size="icon" className="max-sm:size-10" aria-label="Semana anterior" onClick={() => shift(-7)}>
        <ChevronLeft className="size-5" aria-hidden />
      </Button>
      <div role="group" aria-label="Dias da semana" className="flex min-w-0 flex-1 justify-between p-1 sm:gap-1">
        {days.map((day) => {
          const date = parseIsoDate(day)!
          const active = day === selected
          const empty = !!busy && !busy.has(day) && !active && day !== today
          return (
            <button
              key={day}
              type="button"
              aria-pressed={active}
              aria-label={dayTitle(day)}
              disabled={empty}
              onClick={() => onSelect(day)}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-[0.875rem] py-2.5 text-faint outline-none focus-visible:ring-3 focus-visible:ring-ring",
                active ? "bg-card text-foreground" : "enabled:hover:bg-card",
              )}
            >
              <span className="text-[0.6875rem] leading-3.5 font-extrabold uppercase sm:tracking-[0.08em]">
                {day === today ? "Hoje" : weekdayName(day).slice(0, 3)}
              </span>
              <span
                className={cn(
                  "grid size-8.5 place-items-center sm:size-10 rounded-full text-[1.0625rem] font-extrabold",
                  active ? "bg-primary text-primary-foreground" : empty ? "text-faint" : "text-foreground",
                )}
              >
                {format(date, "d")}
              </span>
              <span className={cn("size-1 rounded-full", busy?.has(day) && !active && "bg-border-strong")} />
            </button>
          )
        })}
      </div>
      <Button type="button" variant="secondary" size="icon" className="max-sm:size-10" aria-label="Próxima semana" onClick={() => shift(7)}>
        <ChevronRight className="size-5" aria-hidden />
      </Button>
    </div>
  )
}
