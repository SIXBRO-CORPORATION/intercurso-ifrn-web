import type { Activity } from "../schemas/notification-schema"

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

function groupOf(item: Activity, now: Date) {
  if (item.type === "MATCH_LIVE") return "Agora"
  if (!item.type.startsWith("MATCH_")) return "Minha equipe"
  return item.at && sameDay(new Date(item.at), now) ? "Hoje" : "Nos últimos dias"
}

export function activityGroups(items: Activity[], now: Date) {
  return ["Agora", "Hoje", "Minha equipe", "Nos últimos dias"]
    .map((title) => ({ title, items: items.filter((item) => groupOf(item, now) === title) }))
    .filter((group) => group.items.length > 0)
}

/** Mesma janela do backend: seg a sex, das 7h às 12h, hoje. */
export function duringClass(at: string | null | undefined, now: Date) {
  if (!at) return false
  const date = new Date(at)
  return sameDay(date, now) && date.getDay() % 6 !== 0 && date.getHours() >= 7 && date.getHours() < 12
}
