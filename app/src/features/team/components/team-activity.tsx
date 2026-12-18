import { cn } from "@/lib/utils"
import type { ActivityItem } from "../utils/team-room"

/** Quem entrou e quando; o item que acabou de chegar leva o ponto verde. */
export function TeamActivity({ items }: { items: ActivityItem[] }) {
    if (!items.length) return null
    return (
        <section aria-labelledby="team-activity-title" className="flex flex-col gap-5 rounded-2xl bg-card p-6">
            <h2 id="team-activity-title" className="type-h2">
                Atividade
            </h2>
            <ul className="flex flex-col gap-3.5">
                {items.map((item) => (
                    <li key={item.id} className="flex items-start gap-3">
                        <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.fresh ? "bg-live" : "bg-border-strong")} />
                        <span className="flex flex-col">
                            <span className="text-sm leading-5 font-semibold">{item.text}</span>
                            <span className="text-xs text-faint">{item.time}</span>
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    )
}
