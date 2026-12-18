"use client"

import { useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import { Check, Copy, Download, Maximize2, RefreshCw, Share2 } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { useModalities } from "@/features/modality"
import { useActiveSeason } from "@/features/season"
import { renderArt, type Art } from "@/features/share"
import { Page } from "@/shared/components/page"
import { ErrorState, InlineError, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/components/ui/dialog"
import { Empty, EmptyDescription, EmptyTitle } from "@/shared/components/ui/empty"
import { useTeam } from "../hooks/use-team"
import type { TeamDetail } from "../schemas/team-detail-schema"
import { buildInviteUrl, inviteDeadlineLabel, inviteMessage, membersInsideLabel, missingMembers } from "../utils/create-team"
import { getInvitePermission, type TeamViewer } from "../utils/team-permissions"
import { deadlineLabel } from "../utils/team-room"
import { getTeamLoadErrorKind } from "../utils/team-error"
import { InviteArt } from "./invite-art"
import { TeamActionDialog } from "./team-action-dialog"

const LOADING_LABEL = "Carregando o convite…"

type Props = { team: TeamDetail; token: string }

function toArt(team: TeamDetail, minMembers: number, deadline: string | null): Art {
    const missing = missingMembers(minMembers, team.members.length)
    return {
        tone: "yellow",
        tag: "CONVITE",
        title: `${team.name} precisa de você.`,
        subtitle: team.modality_name ?? undefined,
        band: missing > 0 ? `FALTAM ${missing}` : undefined,
        footer: [membersInsideLabel(team.members.length, minMembers), deadline].filter(Boolean).join(" · "),
    }
}

type TileProps = { icon: React.ReactNode; title: string; hint: string; onClick: () => void }

function Tile({ icon, title, hint, onClick }: TileProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex min-w-40 flex-1 flex-col items-start gap-2.5 rounded-lg bg-muted p-4.5 text-left outline-none hover:bg-selected focus-visible:ring-3 focus-visible:ring-ring"
        >
            <span aria-hidden>{icon}</span>
            <span className="flex flex-col gap-0.5">
                <span className="font-extrabold">{title}</span>
                <span className="text-xs leading-4 text-muted-foreground">{hint}</span>
            </span>
        </button>
    )
}

function TeamCall({ team, token, viewer }: Props & { viewer: TeamViewer }) {
    const season = useActiveSeason()
    const modalities = useModalities()
    const rule = modalities.data?.find((modality) => modality.modality_id === team.modality_id)
    const minMembers = rule?.min_members ?? team.members.length
    const registrationEnd = season.data?.registration_end_date
    const weekday = deadlineLabel(registrationEnd)?.split(",")[0]
    const missing = missingMembers(minMembers, team.members.length)
    const url = buildInviteUrl(window.location.origin, token)

    const [message, setMessage] = useState(() => inviteMessage(team.name, team.modality_name ?? "", missing, weekday))
    const [notice, setNotice] = useState("")
    const [failed, setFailed] = useState(false)
    const [qrOpen, setQrOpen] = useState(false)
    const [regenerating, setRegenerating] = useState(false)
    const regenerate = getInvitePermission(team, viewer)
    const text = `${message.trim()} ${url}`.trim()

    function say(next: string) {
        setFailed(false)
        setNotice(next)
    }

    async function copy() {
        try {
            await navigator.clipboard.writeText(text)
            say("Convite copiado. Cole no grupo do time.")
        } catch {
            setNotice("")
            setFailed(true)
        }
    }

    async function download() {
        try {
            const blob = await renderArt(toArt(team, minMembers, inviteDeadlineLabel(registrationEnd)), "story")
            const link = URL.createObjectURL(blob)
            Object.assign(document.createElement("a"), { href: link, download: `convite-${team.name}.png` }).click()
            URL.revokeObjectURL(link)
            say("Story baixado.")
        } catch {
            setNotice("")
            setFailed(true)
        }
    }

    async function share() {
        // Sem o compartilhamento do sistema, o convite vai para a área de transferência.
        if (typeof navigator.share !== "function") return copy()
        try {
            await navigator.share({ title: `${team.name} precisa de você`, text: message.trim(), url })
        } catch (error) {
            if ((error as Error).name !== "AbortError") setFailed(true)
        }
    }

    return (
        <Page title="Chamar o time" back={{ label: team.name, href: href("team", { id: team.team_id }) }}>
            <div className="flex flex-wrap items-start gap-8">
                <div className="flex min-w-0 flex-[0_1_26.25rem] flex-col items-center gap-4">
                    <InviteArt
                        teamName={team.name}
                        modalityName={team.modality_name ?? ""}
                        memberNames={team.members.map((member) => member.name)}
                        minMembers={minMembers}
                        deadline={inviteDeadlineLabel(registrationEnd)}
                    />
                    <p className="type-small text-center text-muted-foreground">A arte atualiza sozinha quando alguém entra.</p>
                </div>
                <div className="flex min-w-0 flex-[1_1_27.5rem] flex-col gap-5">
                    <section className="flex flex-col gap-5 rounded-2xl bg-card p-7">
                        <div className="flex items-baseline justify-between gap-3">
                            <h2 className="type-h2">Mensagem</h2>
                            <span className="text-xs text-faint">Vai junto com o link</span>
                        </div>
                        <label htmlFor="team-invite-message" className="sr-only">
                            Mensagem do convite
                        </label>
                        <textarea
                            id="team-invite-message"
                            rows={3}
                            value={message}
                            onChange={(event) => {
                                setMessage(event.target.value)
                                say("")
                            }}
                            className="w-full resize-none rounded-[0.875rem] border border-border-strong bg-muted p-4 leading-5.5 text-foreground outline-none focus-visible:border-foreground"
                        />
                        <div className="flex items-center gap-3 rounded-[0.875rem] border border-border bg-background py-3 pr-3 pl-4 max-sm:flex-col max-sm:items-stretch">
                            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text-secondary">{url.replace(/^https?:\/\//, "")}</span>
                            <Button type="button" className="px-6 text-base" onClick={() => void copy()}>
                                {notice.startsWith("Convite copiado") ? <Check aria-hidden /> : <Copy aria-hidden />}
                                {notice.startsWith("Convite copiado") ? "Copiado" : "Copiar convite"}
                            </Button>
                        </div>
                        <span role="status" className="sr-only">
                            {notice}
                        </span>
                        {failed && <InlineError>Não foi possível concluir. Tente de novo.</InlineError>}
                        <div className="flex flex-wrap gap-3">
                            <Tile icon={<Download className="size-5.5" />} title="Baixar story" hint="Imagem 1080 x 1920 para postar" onClick={() => void download()} />
                            <Tile icon={<Share2 className="size-5.5" />} title="Compartilhar" hint="WhatsApp, Instagram e outros" onClick={() => void share()} />
                        </div>
                    </section>
                    <section aria-labelledby="team-call-qr" className="flex flex-col items-start gap-4 rounded-2xl bg-card p-7">
                        <h2 id="team-call-qr" className="type-h2">
                            QR na sala
                        </h2>
                        <p className="text-muted-foreground">Projete na sala de aula: quem apontar a câmera do celular entra direto na equipe.</p>
                        <Button type="button" variant="secondary" onClick={() => setQrOpen(true)}>
                            <Maximize2 aria-hidden /> Mostrar em tela cheia
                        </Button>
                    </section>
                    {regenerate.state !== "hidden" && (
                        <div className="flex flex-col items-start gap-1.5">
                            <Button type="button" variant="ghost" disabled={regenerate.state === "blocked"} aria-describedby={regenerate.state === "blocked" ? "team-call-regenerate-reason" : undefined} onClick={() => setRegenerating(true)}>
                                <RefreshCw aria-hidden /> Gerar novo convite
                            </Button>
                            {regenerate.state === "blocked" && (
                                <p id="team-call-regenerate-reason" className="type-small text-muted-foreground">
                                    {regenerate.reason}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>
            {qrOpen && (
                <Dialog open onOpenChange={(open) => !open && setQrOpen(false)}>
                    <DialogContent layout="form">
                        <DialogTitle>{team.name}</DialogTitle>
                        <DialogDescription>Aponte a câmera do celular para entrar na equipe.</DialogDescription>
                        {/* Os módulos usam a cor do fundo da página sobre uma placa clara, que dá a margem silenciosa do QR Code. */}
                        <div className="mx-auto w-fit rounded-xl bg-foreground p-4 text-background">
                            <QRCodeSVG value={url} size={320} fgColor="currentColor" bgColor="transparent" title={`QR Code do convite da ${team.name}`} className="max-w-full" />
                        </div>
                    </DialogContent>
                </Dialog>
            )}
            {regenerating && <TeamActionDialog key="regenerate" teamId={team.team_id} teamName={team.name} action={{ kind: "regenerate" }} onClose={() => setRegenerating(false)} />}
        </Page>
    )
}

/** Tela `/equipes/:id/convite`: arte, mensagem, link, story e QR. Só quem recebe o token (dono e monitor) chama o time. */
export function TeamCallView({ teamId }: { teamId: string }) {
    const { user } = useAuth()
    const team = useTeam(teamId)
    const viewer: TeamViewer = { userId: user?.userId, role: user?.role }
    const back = { label: "Você", href: href("profile") }

    if (team.isPending) {
        return (
            <Page title="Chamar o time" back={back}>
                <ListSkeleton label={LOADING_LABEL} />
            </Page>
        )
    }
    if (!team.data) {
        const kind = getTeamLoadErrorKind(team.error)
        return (
            <Page title="Chamar o time" back={back}>
                {kind === "forbidden" || kind === "not_found" ? (
                    <Empty role="status">
                        <EmptyTitle>Você não tem acesso a essa equipe</EmptyTitle>
                        <EmptyDescription>Ela não existe ou você não faz parte dela.</EmptyDescription>
                    </Empty>
                ) : (
                    <ErrorState title="Não foi possível carregar a equipe." description="Verifique sua conexão e tente de novo." onRetry={() => team.refetch()} />
                )}
            </Page>
        )
    }
    if (!team.data.invite_token) {
        return (
            <Page title="Chamar o time" back={{ label: team.data.name, href: href("team", { id: team.data.team_id }) }}>
                <Empty role="status">
                    <EmptyTitle>O convite não está disponível</EmptyTitle>
                    <EmptyDescription>Só quem criou a equipe chama o time, e depois da inscrição o convite fica fechado.</EmptyDescription>
                </Empty>
            </Page>
        )
    }
    return <TeamCall team={team.data} token={team.data.invite_token} viewer={viewer} />
}
