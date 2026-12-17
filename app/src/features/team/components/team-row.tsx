import type { ReactNode } from "react"
import { Avatar } from "@/shared/components/ui/avatar"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { TeamSummary } from "../schemas/team-schema"

export function TeamRow({ team, detail, children }: { team: TeamSummary; detail: string; children?: ReactNode }) {
    return (
        <li className="flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0">
            <Avatar size="md" name={team.name} src={resolvePhotoSrc(team.photo)} />
            <div className="min-w-35 flex-1">
                <h2 className="type-h3 truncate">{team.name}</h2>
                <p className="type-small font-semibold text-muted-foreground">{detail}</p>
            </div>
            {children && <div className="flex flex-wrap gap-2">{children}</div>}
        </li>
    )
}
