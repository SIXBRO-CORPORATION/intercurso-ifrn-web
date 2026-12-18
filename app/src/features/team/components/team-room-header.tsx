"use client"

import Link from "next/link"
import { Ellipsis, LogOut, Megaphone, Send, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { href } from "@/core/routes/route-registry"
import { Avatar } from "@/shared/components/ui/avatar"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { TeamDetail } from "../schemas/team-detail-schema"
import type { Permission } from "../utils/team-permissions"
import { ROOM_PHASE_LABELS, type RoomPhase } from "../utils/team-room"

const SUBMIT_REASON_ID = "team-submit-reason"

type Props = {
    team: TeamDetail
    phase: RoomPhase
    /** Só quem recebe o token do convite (dono e monitor) vê o botão de chamar. */
    canInvite: boolean
    /** Em rascunho: o dono inscreve a equipe. */
    submit: Permission
    leave: Permission
    remove: Permission
    onSubmit: () => void
    onLeave: () => void
    onDelete: () => void
}

function MenuAction({ permission, icon, label, danger, onClick }: { permission: Permission; icon: React.ReactNode; label: string; danger?: boolean; onClick: () => void }) {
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
                {blocked && <span className="text-xs text-muted-foreground">{permission.reason}</span>}
            </span>
        </button>
    )
}

/** Escudo, nome, status e as ações principais; "Sair" e "Excluir" ficam no menu de opções. */
export function TeamRoomHeader({ team, phase, canInvite, submit, leave, remove, onSubmit, onLeave, onDelete }: Props) {
    const blocked = submit.state === "blocked"
    const hasMenu = leave.state !== "hidden" || remove.state !== "hidden"
    const closed = phase === "closed"

    return (
        <header className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-5">
                <Avatar name={team.name} src={resolvePhotoSrc(team.photo)} className="size-20 text-[1.625rem]" />
                <div className="flex min-w-0 flex-col gap-1.5">
                    <h1 className="type-h1 truncate">{team.name}</h1>
                    <span className="flex items-center gap-2 font-semibold text-muted-foreground">
                        {team.modality_name}
                        <Badge>{ROOM_PHASE_LABELS[phase]}</Badge>
                    </span>
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {closed && submit.state !== "hidden" && (
                    <Button
                        type="button"
                        size="lg"
                        disabled={blocked}
                        aria-describedby={blocked ? SUBMIT_REASON_ID : undefined}
                        className="bg-live px-7 font-extrabold text-live-foreground hover:bg-live hover:brightness-110"
                        onClick={onSubmit}
                    >
                        <Send aria-hidden /> Inscrever equipe
                    </Button>
                )}
                {canInvite && (
                    <Button asChild size="lg" variant={closed ? "secondary" : "default"} className={closed ? "px-5.5" : "px-7"}>
                        <Link href={href("teamCall", { id: team.team_id })}>
                            <Megaphone aria-hidden /> {closed ? "Chamar reservas" : "Chamar o time"}
                        </Link>
                    </Button>
                )}
                {hasMenu && (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button type="button" variant="secondary" size="icon" className="rounded-full" aria-label="Mais opções da equipe">
                                <Ellipsis aria-hidden />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent align="end" role="menu" aria-label="Opções da equipe" className="flex w-72 flex-col gap-0.5 rounded-xl p-2">
                            <MenuAction permission={leave} icon={<LogOut />} label="Sair da equipe" onClick={onLeave} />
                            <MenuAction permission={remove} icon={<Trash2 />} label="Excluir equipe" danger onClick={onDelete} />
                        </PopoverContent>
                    </Popover>
                )}
            </div>
            {blocked && (
                <p id={SUBMIT_REASON_ID} className="type-small basis-full text-warning">
                    {submit.reason}
                </p>
            )}
        </header>
    )
}
