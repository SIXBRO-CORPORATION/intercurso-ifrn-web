"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CircleAlert, LoaderCircle, UserPlus } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { Page } from "@/shared/components/page"
import { ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import { INVITE_BLOCK_TITLES } from "../constants"
import { useJoinTeam } from "../hooks/use-join-team"
import { useTeamInvite } from "../hooks/use-team-invite"
import { isInviteBlock, parseInviteError, type InviteError } from "../utils/invite-error"
import { TeamInviteCard } from "./team-invite-card"

const BACK = { label: "Minhas equipes", href: href("myTeams") }

function InviteBlocked({ error }: { error: InviteError }) {
    return (
        <div role="alert" className="mx-auto flex w-full max-w-110 flex-col items-center gap-2 rounded-2xl bg-card px-6 py-10 text-center">
            <span className="mb-2 grid size-16 place-items-center rounded-full bg-muted">
                <CircleAlert className="size-7" aria-hidden />
            </span>
            <h2 className="type-title">{INVITE_BLOCK_TITLES[error.kind] ?? INVITE_BLOCK_TITLES.blocked}</h2>
            <p className="text-text-secondary">{error.message}</p>
            <Button asChild size="lg" className="mt-4">
                <Link href={href("myTeams")}>Ver minhas equipes</Link>
            </Button>
        </div>
    )
}

/** Tela do link `/convite/:token`: mostra a equipe e deixa o aluno entrar nela. */
export function TeamInviteView({ token }: { token: string }) {
    const router = useRouter()
    const invite = useTeamInvite(token)
    const join = useJoinTeam(token)

    const loadError = invite.error ? parseInviteError(invite.error) : null
    const joinError = join.error ? parseInviteError(join.error) : null
    const blocked = [joinError, loadError].find((error) => error && isInviteBlock(error.kind)) ?? null
    const alreadyMember = blocked?.kind === "already_member"

    // Quem já é membro não tem o que decidir aqui: vai para as suas equipes.
    useEffect(() => {
        if (alreadyMember) router.replace(href("myTeams"))
    }, [alreadyMember, router])

    if (join.isSuccess && invite.data) {
        return (
            <Page title="Convite" back={BACK}>
                <TeamInviteCard invite={invite.data} members={invite.data.members_count + 1} overline="Convite aceito">
                    <Alert variant="success" role="status">
                        <UserPlus aria-hidden />
                        <AlertTitle>Você entrou na equipe!</AlertTitle>
                        <AlertDescription>Agora você é integrante da {invite.data.name}.</AlertDescription>
                    </Alert>
                    <Button asChild size="lg" className="w-full">
                        <Link href={href("myTeams")}>Ver minhas equipes</Link>
                    </Button>
                </TeamInviteCard>
            </Page>
        )
    }

    let content
    if (alreadyMember) content = <ListSkeleton label="Levando você para a sua equipe…" count={1} />
    else if (blocked) content = <InviteBlocked error={blocked} />
    else if (invite.isPending) content = <ListSkeleton label="Carregando o convite…" count={1} />
    else if (!invite.data) {
        content = (
            <ErrorState
                title="Não foi possível carregar o convite."
                description={loadError?.message ?? "Verifique sua conexão e tente de novo."}
                onRetry={() => invite.refetch()}
            />
        )
    } else {
        content = (
            <TeamInviteCard invite={invite.data} members={invite.data.members_count} overline="Convite para equipe">
                {joinError && (
                    <Alert variant="destructive">
                        <CircleAlert aria-hidden />
                        <AlertTitle>{joinError.message}</AlertTitle>
                    </Alert>
                )}
                <Button size="lg" className="w-full" disabled={join.isPending} onClick={() => join.mutate()}>
                    {join.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <UserPlus aria-hidden />}
                    {join.isPending ? "Entrando…" : "Entrar na equipe"}
                </Button>
                <Button asChild variant="ghost" className="w-full">
                    <Link href={href("myTeams")}>Agora não</Link>
                </Button>
            </TeamInviteCard>
        )
    }

    return (
        <Page title="Convite" back={BACK}>
            {content}
        </Page>
    )
}
