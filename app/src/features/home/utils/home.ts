import { addDays, differenceInCalendarDays } from "date-fns"
import { formatScheduledSlot, matchDay, weekdayName, type Match } from "@/features/match"
import { parseIsoDate, toIsoDate } from "@/lib/iso-date"

const byTime = (a: Match, b: Match) => (a.scheduled_date ?? "\uffff").localeCompare(b.scheduled_date ?? "\uffff")

export const scheduledByTime = (matches: Match[]) => matches.filter((match) => match.status === "SCHEDULED").sort(byTime)

export const countGameDays = (matches: Match[]) => new Set(matches.flatMap((match) => matchDay(match) ?? [])).size

/** "Os jogos voltam na segunda, às 08:00." */
export function returnMessage(next: Match | undefined, today: string) {
  const day = next && matchDay(next)
  if (!next?.scheduled_date || !day) return "Ainda não há jogos marcados depois de amanhã."
  const weekday = weekdayName(day)
  const far = differenceInCalendarDays(parseIsoDate(day)!, parseIsoDate(today)!) > 7
  const date = day.split("-").reverse().slice(0, 2).join("/")
  const when = far ? `em ${date}` : `${/^(sábado|domingo)$/.test(weekday) ? "no" : "na"} ${weekday}`
  const time = formatScheduledSlot(next.scheduled_date)?.time
  return `Os jogos voltam ${when}${time ? `, às ${time}` : ""}.`
}

export const tomorrowOf = (today: string) => toIsoDate(addDays(parseIsoDate(today)!, 1))
