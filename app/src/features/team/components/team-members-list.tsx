import { Crown, Star } from "lucide-react"
import { Avatar } from "@/shared/components/ui/avatar"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { TeamDetail, TeamMember } from "../schemas/team-detail-schema"
import type { TeamAction } from "../utils/team-action"
import { getMemberRoles, joinedAtLabel, sortMembers } from "../utils/team-detail"
import { getCaptainPermission, getRemovePermission, type Permission, type TeamViewer } from "../utils/team-permissions"
import { getTeamCountLabel } from "../utils/team-card"

const LOCKED_NOTE_ID = "team-members-locked"

type Props = { team: TeamDetail; viewer: TeamViewer; onAction: (action: TeamAction) => void }

function RoleBadges({ team, member }: { team: TeamDetail; member: TeamMember }) {
    return getMemberRoles(team, member).map((role) => (
        <Badge key={role} variant={role === "Membro" ? "neutral" : "warning"}>
            {role === "Dono" && <Crown className="size-3" aria-hidden />}
            {role === "Capitão" && <Star className="size-3" aria-hidden />}
            {role}
        </Badge>
    ))
}

/** Ação oculta some; bloqueada continua visível, desabilitada e ligada ao motivo. */
function MemberButton({ permission, label, memberName, danger, onClick }: { permission: Permission; label: string; memberName: string; danger?: boolean; onClick: () => void }) {
    if (permission.state === "hidden") return null
    const blocked = permission.state === "blocked"
    return (
        <Button
            type="button"
            size="sm"
            variant={danger ? "danger-ghost" : "secondary"}
            disabled={blocked}
            aria-label={`${label} ${memberName}`}
            aria-describedby={blocked ? LOCKED_NOTE_ID : undefined}
            title={blocked ? permission.reason : undefined}
            onClick={onClick}
        >
            {label}
        </Button>
    )
}

/** Integrantes com papel, doação, data de entrada e as ações que o usuário pode fazer em cada um. */
export function TeamMembersList({ team, viewer, onAction }: Props) {
    const members = sortMembers(team)
    const lockedReason = members
        .flatMap((member) => [getCaptainPermission(team, viewer, member), getRemovePermission(team, viewer, member)])
        .find((permission) => permission.state === "blocked")

    return (
        <section aria-labelledby="team-members-title" className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
                <h2 id="team-members-title" className="type-h2">
                    Jogadores
                </h2>
                <span className="type-small font-semibold text-muted-foreground">{getTeamCountLabel(members.length, team.max_members)}</span>
            </div>
            {lockedReason?.state === "blocked" && (
                <p id={LOCKED_NOTE_ID} className="type-small text-muted-foreground">
                    {lockedReason.reason}
                </p>
            )}
            <Card asChild>
                <ul className="px-6 py-2">
                    {members.map((member) => {
                        const joined = joinedAtLabel(member.joined_at)
                        return (
                            <li key={member.user_id} className="flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0">
                                <Avatar size="md" name={member.name} src={resolvePhotoSrc(member.photo)} />
                                <div className="min-w-35 flex-1">
                                    <h3 className="type-h3 truncate">{member.name}</h3>
                                    <p className="type-small font-semibold text-muted-foreground">{joined ?? "Entrada sem data"}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <RoleBadges team={team} member={member} />
                                    <Badge variant={member.has_donated ? "success" : "neutral"}>{member.has_donated ? "Doação feita" : "Doação pendente"}</Badge>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <MemberButton permission={getCaptainPermission(team, viewer, member)} label="Tornar capitão" memberName={member.name} onClick={() => onAction({ kind: "captain", member })} />
                                    <MemberButton permission={getRemovePermission(team, viewer, member)} label="Remover" memberName={member.name} danger onClick={() => onAction({ kind: "remove", member })} />
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </Card>
        </section>
    )
}
