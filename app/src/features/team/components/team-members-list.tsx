"use client"

import { Ellipsis, Star, UserMinus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover"
import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"
import type { TeamAction } from "../utils/team-action"
import { isFresh, memberLine, sortRoomMembers } from "../utils/team-room"
import { getCaptainPermission, getRemovePermission, type Permission, type TeamViewer } from "../utils/team-permissions"
import { MemberAvatar } from "./member-avatar"

type Props = { team: TeamDetail; viewer: TeamViewer; now: Date; onAction: (action: TeamAction) => void }

const isFemale = (member: TeamMember) => member.gender?.toUpperCase() === "FEMALE"

type ItemProps = { permission: Permission; icon: React.ReactNode; label: string; hint: string; danger?: boolean; onClick: () => void }

/** Ação oculta some; bloqueada continua visível, desabilitada e com o motivo no lugar da dica. */
function MenuItem({ permission, icon, label, hint, danger, onClick }: ItemProps) {
    if (permission.state === "hidden") return null
    const blocked = permission.state === "blocked"
    return (
        <button
            type="button"
            role="menuitem"
            disabled={blocked}
            onClick={onClick}
            className={cn(
                "flex items-center gap-3 rounded-md p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring enabled:hover:bg-muted disabled:opacity-60",
                danger ? "text-danger-text" : "text-foreground",
            )}
        >
            <span aria-hidden className="shrink-0 [&>svg]:size-5">
                {icon}
            </span>
            <span className="flex flex-col">
                <span className="text-[0.9375rem] font-bold">{label}</span>
                <span className="text-xs text-muted-foreground">{blocked ? permission.reason : hint}</span>
            </span>
        </button>
    )
}

function MemberMenu({ team, viewer, member, onAction }: { team: TeamDetail; viewer: TeamViewer; member: TeamMember; onAction: (action: TeamAction) => void }) {
    const captain = getCaptainPermission(team, viewer, member)
    const remove = getRemovePermission(team, viewer, member)
    if (captain.state === "hidden" && remove.state === "hidden") return <span className="size-10 shrink-0" aria-hidden />

    const female = isFemale(member)
    return (
        <Popover>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label={`Opções de ${member.name}`}
                    className="grid size-10 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
                >
                    <Ellipsis className="size-5" aria-hidden />
                </button>
            </PopoverTrigger>
            <PopoverContent align="end" role="menu" aria-label={`Opções de ${member.name}`} className="flex w-75 flex-col gap-0.5 rounded-xl p-2">
                <div className="flex items-center gap-3 border-b border-border px-3 pt-2.5 pb-3">
                    <MemberAvatar teamName={team.name} name={member.name} photo={member.photo} size="sm" className="size-9" />
                    <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[0.9375rem] font-extrabold">{member.name}</span>
                        <span className="text-xs text-muted-foreground">Integrante da {team.name}</span>
                    </span>
                </div>
                <MenuItem permission={captain} icon={<Star />} label={female ? "Tornar capitã" : "Tornar capitão"} hint={female ? "Ela recebe um aviso" : "Ele recebe um aviso"} onClick={() => onAction({ kind: "captain", member })} />
                <MenuItem permission={remove} icon={<UserMinus />} label="Remover do time" hint="A vaga volta a ficar aberta" danger onClick={() => onAction({ kind: "remove", member })} />
            </PopoverContent>
        </Popover>
    )
}

/** Integrantes: só nome e papel, nunca matrícula; as ações de cada um ficam no menu da linha. */
export function TeamMembersList({ team, viewer, now, onAction }: Props) {
    const members = sortRoomMembers(team, now)

    return (
        <section aria-labelledby="team-members-title" className="flex flex-col gap-5 rounded-2xl bg-card p-6">
            <div className="flex items-baseline justify-between gap-3">
                <h2 id="team-members-title" className="type-h2">
                    Integrantes ({members.length})
                </h2>
                <span className="type-small text-faint">Só nome e papel, nunca matrícula</span>
            </div>
            <ul className="flex flex-col gap-0.5">
                {members.map((member) => {
                    const fresh = isFresh(member, now)
                    return (
                        <li key={member.user_id} className={cn("flex min-h-16 items-center gap-3.5 rounded-[0.875rem] px-3", fresh && "bg-live-soft")}>
                            <MemberAvatar teamName={team.name} name={member.name} photo={member.photo} />
                            <span className="flex min-w-0 flex-1 flex-col">
                                <span className="flex items-center gap-2 text-[0.9375rem] leading-5 font-bold">
                                    <span className="truncate">{member.name}</span>
                                    {team.captain_id === member.user_id && (
                                        <span aria-hidden className="rounded-xs bg-text-secondary px-1.25 text-[0.6875rem] font-extrabold text-background">
                                            C
                                        </span>
                                    )}
                                </span>
                                <span className={cn("type-small font-semibold", fresh ? "text-live" : "text-muted-foreground")}>{memberLine(team, member, viewer.userId, now)}</span>
                            </span>
                            <MemberMenu team={team} viewer={viewer} member={member} onAction={onAction} />
                        </li>
                    )
                })}
            </ul>
        </section>
    )
}
