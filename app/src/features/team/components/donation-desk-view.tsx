"use client"

import { useEffect, useRef, useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { HandHeart, LoaderCircle } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { useActiveSeason } from "@/features/season"
import { cn } from "@/lib/utils"
import { formFieldClass, sectionLabelClass } from "@/shared/components/form-field"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, InlineError, ListSkeleton } from "@/shared/components/request-states"
import { Avatar } from "@/shared/components/ui/avatar"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import { useConfirmAnyDonation } from "../hooks/use-team-actions"
import { useDonationDesk } from "../hooks/use-review-queue"
import { buildPendingDonations, filterPendingDonations, moveSelection, type PendingDonation } from "../utils/donation-desk"
import { parseTeamActionError } from "../utils/team-error"
import { MissingTeams } from "./missing-teams"

const TITLE = "Balcão de doações"
const BACK = { label: "Inscrições", href: href("registrations") }

type Done = { key: string; name: string; team: string; time: string }

function DeskContent({ items }: { items: PendingDonation[] }) {
    const confirm = useConfirmAnyDonation()
    const input = useRef<HTMLInputElement>(null)
    const [query, setQuery] = useState("")
    const [selected, setSelected] = useState(0)
    const [done, setDone] = useState<Done[]>([])
    const [busy, setBusy] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const results = filterPendingDonations(items, query)
    const searching = query.trim().length > 0
    const current = Math.min(selected, Math.max(results.length - 1, 0))

    // "/" leva o foco para a busca, como o design mostra.
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement
            if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
                event.preventDefault()
                input.current?.focus()
            }
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [])

    const run = async ({ team, member }: PendingDonation) => {
        if (busy) return
        setBusy(member.user_id)
        setError(null)
        try {
            await confirm.mutateAsync({ teamId: team.team_id, userId: member.user_id })
            setDone((list) => [{ key: `${team.team_id}-${member.user_id}`, name: member.name, team: team.name, time: format(new Date(), "HH:mm") }, ...list])
            setQuery("")
            input.current?.focus()
        } catch (cause) {
            setError(parseTeamActionError(cause))
        } finally {
            setBusy(null)
        }
    }

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault()
            setSelected(moveSelection(current, event.key === "ArrowDown" ? 1 : -1, results.length))
        } else if (event.key === "Enter" && results[current]) {
            event.preventDefault()
            run(results[current])
        }
    }

    return (
        <div className="flex flex-wrap items-start gap-6">
            <div className="flex min-w-0 flex-[2_1_30rem] flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <label htmlFor="desk-search" className="type-small font-bold text-muted-foreground">
                        Digite o nome de quem está entregando
                    </label>
                    <input
                        id="desk-search"
                        ref={input}
                        type="search"
                        autoComplete="off"
                        className={cn(formFieldClass, "h-14")}
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value)
                            setSelected(0)
                        }}
                        onKeyDown={onKeyDown}
                    />
                    <p className="type-small text-faint">
                        <kbd className="font-bold">/</kbd> busca, <kbd className="font-bold">↑</kbd> <kbd className="font-bold">↓</kbd> escolhe, <kbd className="font-bold">Enter</kbd> confirma
                    </p>
                </div>
                {error && <InlineError>{error}</InlineError>}
                {done[0] && (
                    <p role="status" className="rounded-lg bg-live-soft px-4 py-3 type-small font-bold text-live">
                        Doação de {done[0].name} confirmada
                    </p>
                )}
                <section aria-label={searching ? "Resultados" : "Doações pendentes"} className="flex flex-col gap-2">
                    <h2 className={sectionLabelClass}>{searching ? `${results.length} ${results.length === 1 ? "resultado" : "resultados"} para “${query.trim()}”` : `Doações pendentes (${items.length})`}</h2>
                    {results.length === 0 ? (
                        <EmptyState title={searching ? "Ninguém com esse nome pendente" : "Nenhuma doação pendente"} description={searching ? "Confira a grafia ou veja a lista completa." : "Todas as doações das equipes enviadas estão confirmadas."} />
                    ) : (
                        <ul className="rounded-xl bg-card px-4 py-1">
                            {results.map((item, index) => {
                                const active = index === current
                                return (
                                    <li key={`${item.team.team_id}-${item.member.user_id}`} aria-current={active ? "true" : undefined} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border-t border-border px-2 py-3 first:border-t-0", active && "bg-muted")}>
                                        <Avatar size="md" name={item.member.name} src={resolvePhotoSrc(item.member.photo)} />
                                        <div className="min-w-40 flex-1">
                                            <p className="font-extrabold">{item.member.name}</p>
                                            <p className="type-small text-muted-foreground">
                                                {item.team.name}
                                                {item.team.modality_name ? `, ${item.team.modality_name}` : ""}
                                            </p>
                                        </div>
                                        {item.team.status === "APPROVED" && <Badge variant="neutral">equipe já aprovada</Badge>}
                                        <Button size="sm" disabled={busy !== null} aria-label={`Confirmar, ${item.member.name}`} onClick={() => run(item)}>
                                            {busy === item.member.user_id ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
                                            Confirmar
                                        </Button>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                    {results[current]?.team.status === "APPROVED" && (
                        <p className="type-small text-muted-foreground">A equipe já foi aprovada e esta doação ficou pendente. Confirmar não muda a aprovação.</p>
                    )}
                </section>
            </div>
            <aside aria-label="Resumo do balcão" className="flex max-w-90 min-w-0 flex-[1_1_18.75rem] flex-col gap-4 rounded-xl bg-card p-6">
                <h2 className={sectionLabelClass}>Confirmadas hoje</h2>
                <p className="text-[2rem] leading-10 font-extrabold tabular-nums">{done.length}</p>
                {done.length > 0 && (
                    <ul className="flex flex-col gap-3">
                        {done.slice(0, 5).map((entry) => (
                            <li key={entry.key} className="flex gap-3">
                                <span className="type-small font-bold text-faint tabular-nums">{entry.time}</span>
                                <span className="flex flex-col">
                                    <span className="font-bold">{entry.name}</span>
                                    <span className="type-small text-muted-foreground">{entry.team}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
                <p className="type-small text-muted-foreground">
                    Faltam <strong className="tabular-nums">{items.length}</strong> doações de equipes enviadas. Quem doar depois do prazo não trava a aprovação já feita.
                </p>
            </aside>
        </div>
    )
}

/** Tela `/inscricoes/balcao`: o monitor acha a pessoa pelo nome e confirma a doação na hora. */
export function DonationDeskView() {
    const season = useActiveSeason()
    const desk = useDonationDesk(season.data?.season_id)
    const today = format(new Date(), "EEE, d MMM", { locale: ptBR }).replaceAll(".", "")
    const subtitle = `${today[0].toUpperCase()}${today.slice(1)}. Confira o alimento, ache a pessoa e confirme.`

    if (season.isPending || (season.data && desk.pending)) {
        return (
            <Page title={TITLE} back={BACK} backAbove>
                <ListSkeleton label="Carregando as doações…" />
            </Page>
        )
    }
    if ((season.isError && season.data === undefined) || desk.failed) {
        return (
            <Page title={TITLE} back={BACK} backAbove>
                <ErrorState title="Não foi possível carregar as doações." description="Verifique sua conexão e tente novamente." onRetry={() => (season.isError ? season.refetch() : desk.refetch())} />
            </Page>
        )
    }
    if (!season.data) {
        return (
            <Page title={TITLE} back={BACK} backAbove>
                <EmptyState title="Nenhuma temporada ativa" description="O balcão abre quando houver uma temporada com equipes enviadas." />
            </Page>
        )
    }
    return (
        <Page
            title={TITLE}
            subtitle={subtitle}
            back={BACK}
            backAbove
            actions={
                <span className="inline-flex items-center gap-2 rounded-full bg-muted px-4 py-2 type-small font-bold">
                    <HandHeart className="size-4" aria-hidden />1 kg de alimento não perecível por atleta
                </span>
            }
        >
            <MissingTeams count={desk.missing} onRetry={desk.refetch} />
            <DeskContent items={buildPendingDonations(desk.details)} />
        </Page>
    )
}
