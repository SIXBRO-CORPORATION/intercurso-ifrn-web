import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { daysLeftLabel, deadlineLabel, getRoomProgress, isFresh, shortName, type RoomPhase } from "../utils/team-room"
import { MemberAvatar } from "./member-avatar"

type Rule = { min_members: number; max_members: number }
type Props = { team: TeamDetail; rule: Rule; phase: RoomPhase; deadline: string | null | undefined; owner: boolean; now: Date }

/** "5 de 7 para inscrever": quem já está, as vagas até o mínimo e o prazo. */
export function TeamProgress({ team, rule, phase, deadline, owner, now }: Props) {
    const progress = getRoomProgress(team, rule)
    const closed = phase === "closed"
    const date = deadlineLabel(deadline)
    const ownerName = team.members.find((member) => member.user_id === team.owner_id)?.name
    const footer = closed
        ? `Mínimo atingido.${date ? ` Inscrições até ${date}.` : ""}`
        : !owner && ownerName
          ? `${shortName(ownerName)} inscreve quando fechar.`
          : date
            ? `Inscrições até ${date}${daysLeftLabel(deadline, now) ? ` (${daysLeftLabel(deadline, now)})` : ""}`
            : null
    const until = date ? ` até ${date.split(",")[0]}` : ""

    return (
        <>
            <section aria-label="Progresso da equipe" className="flex flex-col gap-4 rounded-xl bg-muted p-6">
                <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[1.375rem] leading-7 font-extrabold">
                        {progress.total} de {progress.min} para inscrever
                    </span>
                    <span className="text-[0.8125rem] font-semibold text-muted-foreground">
                        mínimo {progress.min}, até {progress.max}
                    </span>
                </div>
                <ul aria-label="Integrantes" className="flex flex-wrap gap-2.5">
                    {team.members.map((member) => (
                        <li key={member.user_id}>
                            <MemberAvatar teamName={team.name} name={member.name} photo={member.photo} className="size-13" ring={isFresh(member, now)} />
                        </li>
                    ))}
                    {Array.from({ length: progress.emptySlots }, (_, index) => (
                        <li key={index} aria-hidden className="size-13 rounded-full border-2 border-dashed border-border-strong" />
                    ))}
                </ul>
                <div role="progressbar" aria-label="Integrantes até o mínimo" aria-valuemin={0} aria-valuemax={progress.min} aria-valuenow={Math.min(progress.total, progress.min)} className="h-1.5 rounded-full bg-selected">
                    <div className="h-full rounded-full bg-live" style={{ width: `${progress.percent}%` }} />
                </div>
                {footer && <span className="type-small text-muted-foreground">{footer}</span>}
            </section>
            {closed && (
                <div role="status" className="flex items-center gap-4 rounded-xl bg-live-soft px-6 py-5">
                    <span className={cn("grid size-12 shrink-0 place-items-center rounded-full bg-live text-live-foreground")}>
                        <Check className="size-6" aria-hidden />
                    </span>
                    <span className="flex flex-col gap-0.5">
                        <span className="text-[1.0625rem] font-extrabold">Time fechado. Já dá para inscrever.</span>
                        <span className="type-small text-text-secondary">
                            Até {progress.max} atletas: dá para chamar reservas antes ou depois de inscrever{until ? `,${until}` : ""}.
                        </span>
                    </span>
                </div>
            )}
        </>
    )
}
