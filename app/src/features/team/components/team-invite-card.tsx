import type { ReactNode } from "react"
import { Avatar } from "@/shared/components/ui/avatar"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { TeamInvite } from "../schemas/invite-schema"

const NO_VALUE = "—"

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0 rounded-md bg-muted p-3">
            <dd className="type-h3 truncate">{value}</dd>
            <dt className="type-small text-muted-foreground">{label}</dt>
        </div>
    )
}

type Props = {
    invite: TeamInvite
    /** Quantos já estão na equipe; diferente do convite carregado quando o aluno acabou de entrar. */
    members: number
    overline: string
    children?: ReactNode
}

/** Apresentação da equipe do convite: escudo, nome, modalidade, vagas, dono e capitão. */
export function TeamInviteCard({ invite, members, overline, children }: Props) {
    const context = [invite.modality_name, invite.season_name].filter(Boolean).join(" · ")
    return (
        <section aria-labelledby="invite-team-name" className="mx-auto flex w-full max-w-110 flex-col items-center gap-3 rounded-2xl bg-card px-6 py-7 text-center">
            <p className="type-overline text-muted-foreground">{overline}</p>
            <Avatar size="xl" name={invite.name} src={resolvePhotoSrc(invite.photo)} />
            <h2 id="invite-team-name" className="type-h1 max-w-full break-words">
                {invite.name}
            </h2>
            {context && <p className="text-text-secondary">{context}</p>}
            <dl className="my-2 grid w-full grid-cols-3 gap-2">
                <Stat label="integrantes" value={invite.max_members ? `${members}/${invite.max_members}` : String(members)} />
                <Stat label="dono" value={invite.owner_name || NO_VALUE} />
                <Stat label="capitão" value={invite.captain_name || NO_VALUE} />
            </dl>
            {children}
        </section>
    )
}
