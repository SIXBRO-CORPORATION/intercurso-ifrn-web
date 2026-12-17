import { addDays, differenceInCalendarDays, differenceInMinutes, format, isValid, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import { parseIsoDate, toIsoDate } from "@/lib/iso-date"
import type { Match } from "../types/match"

const DAYS_BEFORE_TODAY = 2
const RELATIVE_DAYS: Record<number, string> = { [-1]: "Ontem", 0: "Hoje", 1: "Amanhã" }

const scheduled = (iso: string | null) => {
  const date = iso ? parseISO(iso) : null
  return date && isValid(date) ? date : null
}

/** Dia local da partida no formato yyyy-MM-dd. */
export function matchDay(match: Pick<Match, "scheduled_date">) {
  const date = scheduled(match.scheduled_date)
  return date && toIsoDate(date)
}

/** Sete dias que contêm o dia escolhido; na semana atual, hoje é o terceiro. */
export function weekOf(day: string, today: Date) {
  const first = addDays(today, -DAYS_BEFORE_TODAY)
  const offset = Math.floor(differenceInCalendarDays(parseIsoDate(day) ?? today, first) / 7) * 7
  return Array.from({ length: 7 }, (_, i) => toIsoDate(addDays(first, offset + i)))
}

/** "Sábado, 12 de dezembro" */
export function dayTitle(day: string) {
  const text = format(parseIsoDate(day) ?? new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })
  return text[0].toUpperCase() + text.slice(1)
}

/** "sábado", sem o "-feira". */
export const weekdayName = (day: string) => format(parseIsoDate(day) ?? new Date(), "EEEE", { locale: ptBR }).replace("-feira", "")

/** "Hoje às 16:45", "Sex 19 às 09:00"; sem horário, só o dia. */
export function slotLabel(iso: string | null, now: Date) {
  const date = scheduled(iso)
  if (!date) return null
  const weekday = `${weekdayName(toIsoDate(date)).slice(0, 3)} ${format(date, "d")}`
  const day = RELATIVE_DAYS[differenceInCalendarDays(date, now)] ?? weekday[0].toUpperCase() + weekday.slice(1)
  return iso!.includes("T") ? `${day} às ${format(date, "HH:mm")}` : day
}

/** "Hoje, em 1h 20"; fora das próximas 24 horas, só o dia. */
export function countdownLabel(iso: string | null, now: Date) {
  const date = scheduled(iso)
  if (!date) return null
  const minutes = differenceInMinutes(date, now)
  const day = slotLabel(format(date, "yyyy-MM-dd"), now)
  if (minutes <= 0 || minutes >= 24 * 60) return day
  const hours = Math.floor(minutes / 60)
  return `${day}, em ${hours ? `${hours}h ${String(minutes % 60).padStart(2, "0")}` : `${minutes} min`}`
}

/** Une as partidas do dia com as ao vivo (que podem ter sido marcadas para outro dia), sem repetir. */
export function mergeLive(day: Match[], live: Match[]) {
  const ids = new Set(day.map((match) => match.match_id))
  return [...live.filter((match) => !ids.has(match.match_id)), ...day]
}
