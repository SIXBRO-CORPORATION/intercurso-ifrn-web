import type { ReactNode } from "react"
import Link from "next/link"
import { href } from "@/core/routes/route-registry"
import { Avatar } from "@/shared/components/ui/avatar"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { TeamSummary } from "../schemas/team-schema"

export function TeamRow({ team, detail, children }: { team: TeamSummary; detail: string; children?: ReactNode }) {
    return (
        <li className="relative flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0">
            <Avatar size="md" name={team.name} src={resolvePhotoSrc(team.photo)} />
            <div className="min-w-35 flex-1">
                <h2 className="type-h3 truncate">
                    {/* A área do link cobre a linha toda; os botões ficam acima dela. */}
                    <Link href={href("team", { id: team.team_id })} className="rounded-xs outline-none after:absolute after:inset-0 focus-visible:ring-3 focus-visible:ring-ring">
                        {team.name}
                    </Link>
                </h2>
                <p className="type-small font-semibold text-muted-foreground">{detail}</p>
            </div>
            {children && <div className="relative flex flex-wrap gap-2">{children}</div>}
        </li>
    )
}
