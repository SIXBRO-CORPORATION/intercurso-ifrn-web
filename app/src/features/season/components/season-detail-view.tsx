"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { Clock, Eye, FileText, Flag, Lock, RotateCcw } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { hasRole } from "@/core/routes/match-route"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { useModalities } from "@/features/modality"
import { setViewMode, viewHome } from "@/features/shell"
import { cn } from "@/lib/utils"
import { Page } from "@/shared/components/page"
import { ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { SEASON_STATUS_BADGES } from "../constants"
import { useSeason } from "../hooks/use-seasons"
import type { SeasonDetail } from "../schemas/season-schema"
import { DATES_HINTS, documentName, getSeasonSubtitle, getTeamCounts, getTeamsSummary, periodLabel, shortDateTime } from "../utils/season-overview"
import { FinishSeasonView } from "./finish-season-view"
import { CloseRegistrationDialog, DatesForm, ReopenRegistrationDialog } from "./registration-controls"
import { CheckItem } from "./check-item"
import { SeasonPhases } from "./season-phases"

const BACK = { href: href("seasons"), label: "Temporadas" }
const actionClass = "px-6.5 text-base"
const linkClass = "text-[0.8125rem] font-bold text-text-secondary hover:text-foreground"

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("flex flex-col gap-5 rounded-2xl bg-card p-6", className)}>{children}</section>
}

function CardTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="type-h2">{title}</h2>
      {action}
    </div>
  )
}

/** `root`: a tela é a própria entrada de Temporada no menu, então não há para onde voltar. */
export function SeasonDetailView({ id, root }: { id: string; root?: boolean }) {
  const season = useSeason(id)
  const back = root ? undefined : BACK

  if (season.isPending) {
    return (
      <Page title="Temporada" back={back} backAbove>
        <ListSkeleton label="Carregando temporada…" count={2} />
      </Page>
    )
  }
  if (season.isError) {
    return (
      <Page title="Temporada" back={back} backAbove>
        <ErrorState title="Não foi possível carregar a temporada." description="Verifique sua conexão e tente novamente." onRetry={() => season.refetch()} />
      </Page>
    )
  }
  return <SeasonOverview season={season.data} back={back} />
}

type Dialog = "close" | "reopen" | null

function SeasonOverview({ season, back }: { season: SeasonDetail; back?: typeof BACK }) {
  const [dialog, setDialog] = useState<Dialog>(null)
  const [editingDates, setEditingDates] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const badge = SEASON_STATUS_BADGES[season.status]
  const { user } = useAuth()
  // A troca de visão é só do admin.
  const adminId = hasRole(user?.role, "ADMIN") ? user?.userId : undefined

  if (finishing && season.status === "IN_PROGRESS") return <FinishSeasonView season={season} onBack={() => setFinishing(false)} />

  const actions =
    season.status === "DRAFT" ? (
      adminId && (
      <Button asChild variant="secondary" className={actionClass}>
        <Link href={viewHome("student")} onClick={() => setViewMode("student", adminId)}>
          <Eye aria-hidden />
          Ver como aluno
        </Link>
      </Button>
      )
    ) : season.status === "REGISTRATION_OPEN" ? (
      <Button type="button" variant="secondary" className={actionClass} onClick={() => setDialog("close")}>
        <Lock aria-hidden />
        Fechar agora
      </Button>
    ) : season.status === "REGISTRATION_CLOSED" ? (
      <Button type="button" variant="secondary" className={actionClass} onClick={() => setDialog("reopen")}>
        <RotateCcw aria-hidden />
        Reabrir inscrições
      </Button>
    ) : season.status === "IN_PROGRESS" ? (
      <Button type="button" variant="secondary" className={actionClass} onClick={() => setFinishing(true)}>
        <Flag aria-hidden />
        Encerrar temporada
      </Button>
    ) : undefined

  return (
    <Page
      title={season.name}
      badge={<Badge variant={badge.variant}>{badge.label}</Badge>}
      subtitle={getSeasonSubtitle(season, season.modality_ids.length)}
      back={back}
      backAbove
      actions={actions}
    >
      <SeasonPhases season={season} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[2_1_32.5rem] flex-col gap-6">{season.status === "DRAFT" ? <OpeningChecklist season={season} onPostpone={() => setEditingDates(true)} /> : <TeamsCard season={season} />}</div>
        <div className="flex max-w-[23.75rem] min-w-0 flex-[1_1_18.75rem] flex-col gap-6">
          <Card>
            <DatesSection season={season} editing={editingDates} setEditing={setEditingDates} />
            <ModalitiesSection seasonId={season.season_id} />
            {season.rules_document && (
              <a
                href={season.rules_document}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Regulamento"
                className="flex items-center gap-3 rounded-[0.875rem] bg-muted px-4 py-3.5 hover:bg-selected"
              >
                <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate type-body font-bold">{documentName(season.rules_document)}</span>
                <span className="type-small text-muted-foreground">Abrir</span>
              </a>
            )}
          </Card>
        </div>
      </div>
      {dialog === "close" && <CloseRegistrationDialog season={season} onClose={() => setDialog(null)} />}
      {dialog === "reopen" && <ReopenRegistrationDialog season={season} onClose={() => setDialog(null)} />}
    </Page>
  )
}

/** Rascunho: o que precisa estar pronto antes de as inscrições abrirem. */
function OpeningChecklist({ season, onPostpone }: { season: SeasonDetail; onPostpone: () => void }) {
  const modalities = season.modality_ids.length
  const period = season.registration_start_date && season.registration_end_date ? periodLabel(season.registration_start_date, season.registration_end_date) : null
  const opens = shortDateTime(season.registration_start_date)
  return (
    <section className="flex flex-col gap-4.5 rounded-2xl bg-card p-7">
      <span className="text-xs font-extrabold tracking-[0.1em] text-faint uppercase">Próximo: abrir inscrições</span>
      <h2 className="text-[1.75rem] leading-[2.125rem] font-extrabold">Abrir as inscrições para o campus</h2>
      <ul className="flex flex-col gap-3">
        <CheckItem ok={modalities > 0}>{modalities === 1 ? "1 modalidade configurada" : `${modalities} modalidades configuradas`}</CheckItem>
        <CheckItem ok={!!season.rules_document}>{season.rules_document ? "Regulamento anexado" : "Regulamento não anexado"}</CheckItem>
        <CheckItem ok={!!period}>{period ? `Datas definidas: ${period}` : "Datas não definidas"}</CheckItem>
      </ul>
      <p className="rounded-[0.875rem] bg-background px-4 py-3.5 text-sm leading-5 text-text-secondary">
        Todos os alunos veem &quot;Inscrições abertas&quot; e podem criar equipes.
        {opens && ` As inscrições abrem sozinhas em ${opens}.`}
      </p>
      <div>
        <Button type="button" variant="secondary" className={actionClass} onClick={onPostpone}>
          <Clock aria-hidden />
          Adiar abertura
        </Button>
      </div>
    </section>
  )
}

function TeamsCard({ season }: { season: SeasonDetail }) {
  const { approved } = getTeamCounts(season)
  const tiles = [
    { label: "criadas", value: season.total_teams_created },
    { label: "enviadas", value: season.total_teams_submitted },
    { label: "aprovadas", value: approved },
  ]
  return (
    <Card>
      <CardTitle title="Equipes" />
      {season.status !== "REGISTRATION_CLOSED" && (
        <dl className="flex gap-2.5" aria-label="Equipes da temporada">
          {tiles.map(({ label, value }) => (
            <div key={label} className="flex flex-1 flex-col-reverse gap-0.5 rounded-[0.875rem] bg-muted p-3.5">
              <dt className="type-small text-muted-foreground">{label}</dt>
              <dd className="text-[1.875rem] leading-none font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <span className="type-small text-muted-foreground">{getTeamsSummary(season)}</span>
    </Card>
  )
}

function DatesSection({ season, editing, setEditing }: { season: SeasonDetail; editing: boolean; setEditing: (value: boolean) => void }) {
  const editLabel = season.status === "DRAFT" ? "Editar datas" : season.status === "REGISTRATION_OPEN" ? "Mudar fechamento" : null
  const tiles = [
    { label: "Inscrições abrem", value: shortDateTime(season.registration_start_date) },
    { label: "Fecham", value: shortDateTime(season.registration_end_date) },
  ]
  return (
    <>
      <CardTitle
        title="Datas"
        action={
          editLabel &&
          !editing && (
            <button type="button" className={linkClass} onClick={() => setEditing(true)}>
              {editLabel}
            </button>
          )
        }
      />
      {editing ? (
        // A chave refaz o formulário quando o backend devolve as datas novas.
        <DatesForm key={`${season.registration_start_date}|${season.registration_end_date}`} season={season} onDone={() => setEditing(false)} />
      ) : (
        <>
          <div className="flex gap-2.5">
            {tiles.map(({ label, value }) => (
              <div key={label} className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[0.875rem] bg-muted p-3.5">
                <span className="type-small text-muted-foreground">{label}</span>
                <span className="text-base font-extrabold">{value ?? "A definir"}</span>
              </div>
            ))}
          </div>
          <span className="type-small text-faint">{DATES_HINTS[season.status]}</span>
        </>
      )}
    </>
  )
}

function ModalitiesSection({ seasonId }: { seasonId: string }) {
  const modalities = useModalities(seasonId)
  return (
    <>
      <CardTitle
        title="Modalidades"
        action={
          <Link href={href("manageModalities")} className={linkClass}>
            Ver todas
          </Link>
        }
      />
      {modalities.isPending ? (
        <ListSkeleton label="Carregando modalidades…" count={2} />
      ) : modalities.isError ? (
        <ErrorState title="Não foi possível carregar as modalidades." onRetry={() => modalities.refetch()} />
      ) : modalities.data.length === 0 ? (
        <p className="type-small text-muted-foreground">Nenhuma modalidade nesta temporada.</p>
      ) : (
        <ul>
          {modalities.data.map((modality) => (
            <li key={modality.modality_id} className="flex justify-between gap-3 border-t border-border py-2.5">
              <span className="type-body font-bold">{modality.name}</span>
              <span className="type-small whitespace-nowrap text-muted-foreground">
                {modality.min_members === modality.max_members ? `${modality.max_members} atletas` : `${modality.min_members} a ${modality.max_members} atletas`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
