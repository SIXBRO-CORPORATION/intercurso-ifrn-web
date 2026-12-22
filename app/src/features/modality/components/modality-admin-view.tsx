"use client"

import Link from "next/link"
import { Check, Info, Plus } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { useActiveSeason } from "@/features/season"
import { cn } from "@/lib/utils"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, InlineError, ListSkeleton } from "@/shared/components/request-states"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { useAllModalities, useModalities } from "../hooks/use-modalities"
import { useSetModalityActive } from "../hooks/use-modality-mutations"
import type { Modality } from "../schemas/modality-schema"
import { parseModalityError } from "../utils/modality-error"
import { getPlayFormatLabel, getScoreLabel, getWhoPlaysLabel } from "../utils/modality-rules"

const TITLE = "Modalidades"
const SUBTITLE = "As regras de cada esporte. Valem para todas as temporadas que usam a modalidade."
const headClass = "px-4 pb-3 text-left text-[0.6875rem] font-extrabold tracking-[0.1em] text-faint uppercase"
const cellClass = "border-t border-border p-4 align-middle text-sm text-text-secondary"

function NewModalityLink() {
  return (
    <Button asChild className="h-12 px-6.5 text-base">
      <Link href={href("createModality")}>
        <Plus aria-hidden />
        Nova modalidade
      </Link>
    </Button>
  )
}

type SeasonScope = { name: string; year: number; modalityIds: Set<string> }

function Stats({ modalities, season }: { modalities: Modality[]; season?: SeasonScope }) {
  const active = modalities.filter((modality) => modality.active).length
  const stats = [
    { label: "cadastradas", value: modalities.length },
    { label: "ativas", value: active },
    season
      ? { label: `no ${season.name}`, value: modalities.filter((modality) => season.modalityIds.has(modality.modality_id)).length }
      : { label: "inativas", value: modalities.length - active },
    { label: "mistas, com cota", value: modalities.filter((modality) => modality.gender_mode === "MIXED").length },
  ]
  return (
    <dl className="flex flex-wrap gap-3">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex flex-[1_1_11.25rem] flex-col-reverse gap-0.5 rounded-[1.125rem] bg-card px-5 py-4.5">
          <dt className="type-small text-muted-foreground">{label}</dt>
          <dd className="text-[1.75rem] leading-none font-extrabold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ModalityAdminView() {
  const modalities = useAllModalities()
  const toggle = useSetModalityActive()
  const activeSeason = useActiveSeason()
  const seasonModalities = useModalities(activeSeason.data?.season_id, !!activeSeason.data)
  // Só mostra a coluna da temporada quando as duas consultas deram certo.
  const season: SeasonScope | undefined =
    activeSeason.data && seasonModalities.data
      ? { name: activeSeason.data.name, year: activeSeason.data.year, modalityIds: new Set(seasonModalities.data.map((modality) => modality.modality_id)) }
      : undefined

  const content = modalities.isPending ? (
    <ListSkeleton label="Carregando modalidades…" />
  ) : modalities.isError ? (
    <ErrorState title="Não foi possível carregar as modalidades." description="Verifique sua conexão e tente novamente." onRetry={() => modalities.refetch()} />
  ) : modalities.data.length === 0 ? (
    <EmptyState title="Nenhuma modalidade cadastrada." description="As modalidades criadas aparecem aqui." />
  ) : (
    <>
      <Stats modalities={modalities.data} season={season} />
      {toggle.isError && <InlineError>{parseModalityError(toggle.error, "Não foi possível alterar a modalidade. Tente novamente.").message}</InlineError>}
      <div className="overflow-x-auto rounded-2xl bg-card px-2 pt-5 pb-2">
        <table className="w-full border-separate border-spacing-0">
          <caption className="sr-only">Modalidades cadastradas</caption>
          <thead>
            <tr>
              <th scope="col" className={headClass}>
                Modalidade
              </th>
              <th scope="col" className={headClass}>
                Quem joga
              </th>
              <th scope="col" className={headClass}>
                Atletas
              </th>
              <th scope="col" className={headClass}>
                Como se joga
              </th>
              {season && (
                <th scope="col" className={headClass}>
                  Em {season.year}
                </th>
              )}
              <th scope="col" className={headClass}>
                Estado
              </th>
              <th scope="col" className={headClass}>
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {modalities.data.map((modality) => {
              const dim = !modality.active && "opacity-55"
              const play = getPlayFormatLabel(modality)
              const score = getScoreLabel(modality.score_type)
              return (
                <tr key={modality.modality_id}>
                  <th scope="row" className={cn(cellClass, "text-left", dim)}>
                    <span className="text-[0.9375rem] font-extrabold text-foreground">{modality.name}</span>
                  </th>
                  <td className={cn(cellClass, dim)}>{getWhoPlaysLabel(modality)}</td>
                  <td className={cn(cellClass, "whitespace-nowrap tabular-nums", dim)}>
                    {modality.min_members === modality.max_members ? modality.max_members : `${modality.min_members} a ${modality.max_members}`}
                  </td>
                  <td className={cn(cellClass, dim)}>
                    {play ?? "—"}
                    {score && <span className="block text-xs text-faint">{score}</span>}
                  </td>
                  {season && (
                    <td className={cn(cellClass, dim)}>
                      {season.modalityIds.has(modality.modality_id) ? (
                        <Check className="size-5 text-live" aria-label="Está na temporada" />
                      ) : (
                        <span className="text-faint">Fora</span>
                      )}
                    </td>
                  )}
                  <td className={cn(cellClass, dim)}>
                    <Badge variant={modality.active ? "success" : "neutral"}>{modality.active ? "Ativa" : "Inativa"}</Badge>
                  </td>
                  <td className={cn(cellClass, "text-right")}>
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-9 px-3.5 text-sm"
                      aria-label={`${modality.active ? "Desativar" : "Ativar"} ${modality.name}`}
                      disabled={toggle.isPending}
                      onClick={() => toggle.mutate({ id: modality.modality_id, active: !modality.active })}
                    >
                      {modality.active ? "Desativar" : "Ativar"}
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="flex gap-2.5 rounded-lg bg-warning-soft px-4.5 py-4 text-sm leading-5 text-text-secondary">
        <Info className="mt-0.5 size-4.5 shrink-0 text-warning" aria-hidden />
        <span>Modalidade inativa não some: as equipes que já existem continuam jogando, ela só não aparece em temporadas novas.</span>
      </p>
    </>
  )

  return (
    <Page title={TITLE} subtitle={SUBTITLE} actions={<NewModalityLink />}>
      {content}
    </Page>
  )
}
