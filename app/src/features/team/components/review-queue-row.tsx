import Link from "next/link"
import { href } from "@/core/routes/route-registry"
import { Avatar } from "@/shared/components/ui/avatar"
import { Button } from "@/shared/components/ui/button"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { TeamDetail } from "../schemas/team-detail-schema"
import type { TeamSummary } from "../schemas/team-schema"
import { getDonationCount, type QueueEntry } from "../utils/team-review"

const plural = (count: number) => `${count} ${count === 1 ? "integrante" : "integrantes"}`

type Props = { team: TeamSummary | TeamDetail; entry?: QueueEntry; action?: string }

/** Linha da fila: escudo, equipe, modalidade e integrantes, o estado da análise e o botão Analisar. */
export function ReviewQueueRow({ team, entry, action = "Analisar" }: Props) {
    const members = "members" in team ? team.members.length : team.members_count
    const donations = "members" in team ? getDonationCount(team) : null
    const progress = entry?.kind === "blocked" ? entry.progress : null
    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border py-4 first:border-t-0">
            <Avatar size="md" name={team.name} src={resolvePhotoSrc(team.photo)} />
            <div className="min-w-44 flex-[1_1_14rem]">
                <h3 className="type-h3 truncate">{team.name}</h3>
                <p className="type-small font-semibold text-muted-foreground">
                    {team.modality_name ? `${team.modality_name}, ` : ""}
                    {plural(members)}
                </p>
            </div>
            <div className="min-w-40 flex-[1_1_11rem]">
                {entry?.kind === "ready" && donations && (
                    <p className="type-small font-bold text-live">
                        {donations.confirmed} de {donations.total} doações
                    </p>
                )}
                {entry?.kind === "blocked" && progress && (
                    <div className="flex flex-col gap-1.5">
                        <p className="type-small font-bold">
                            {progress.confirmed} de {progress.total}
                            <span className="font-semibold text-muted-foreground">, {entry.text}</span>
                        </p>
                        <div role="progressbar" aria-label="Doações confirmadas" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.confirmed} className="h-1.5 max-w-60 rounded-full bg-selected">
                            <div className="h-full rounded-full bg-live" style={{ width: `${progress.total ? (progress.confirmed / progress.total) * 100 : 0}%` }} />
                        </div>
                    </div>
                )}
                {entry?.kind === "blocked" && !progress && <p className="type-small font-bold text-warning">{entry.text}</p>}
            </div>
            <Button asChild variant="secondary">
                <Link href={href("registration", { id: team.team_id })} aria-label={`${action}, ${team.name}`}>
                    {action}
                </Link>
            </Button>
        </li>
    )
}
