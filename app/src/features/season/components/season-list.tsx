"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Plus } from "lucide-react"
import logo from "@/assets/logo-intercurso_branca.png"
import { href } from "@/core/routes/route-registry"
import { sectionLabelClass } from "@/shared/components/form-field"
import { Page } from "@/shared/components/page"
import { ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { SEASON_STATUS_BADGES } from "../constants"
import { useSeasons } from "../hooks/use-seasons"
import type { Season } from "../schemas/season-schema"
import { getRegistrationPeriodLabel } from "../utils/registration-period"

const TITLE = "Temporadas"

export function SeasonList() {
  const seasons = useSeasons()

  if (seasons.isPending) {
    return (
      <Page title={TITLE}>
        <ListSkeleton label="Carregando temporadas…" />
      </Page>
    )
  }
  if (seasons.isError) {
    return (
      <Page title={TITLE}>
        <ErrorState title="Não foi possível carregar as temporadas." description="Verifique sua conexão e tente novamente." onRetry={() => seasons.refetch()} />
      </Page>
    )
  }

  const current = seasons.data.find((season) => season.status !== "FINISHED")
  const others = seasons.data.filter((season) => season !== current)
  const nextYear = Math.max(new Date().getFullYear(), ...seasons.data.map((season) => season.year + 1))
  const lastFinished = others.find((season) => season.status === "FINISHED")

  return (
    <Page title={TITLE} subtitle={current ? `${current.name} é a temporada atual.` : "Nenhum Intercurso rolando agora."}>
      <section className="flex flex-wrap items-center gap-10 rounded-3xl bg-card p-7 rail:p-12">
        <div className="flex flex-[1_1_22.5rem] flex-col items-start gap-3.5">
          <Image src={logo} alt="" width={36} height={62} className="h-15.5 w-auto" />
          {current ? <CurrentSeason season={current} /> : <StartSeason year={nextYear} lastFinished={lastFinished} />}
        </div>
        <div className="flex min-w-0 flex-[1_1_23.75rem] flex-col gap-3">
          <span className={sectionLabelClass}>{others.every((season) => season.status === "FINISHED") ? "Temporadas anteriores" : "Outras temporadas"}</span>
          {others.length === 0 ? (
            <p className="rounded-xl bg-popover px-5 py-4 type-small text-muted-foreground">Nenhuma temporada anterior.</p>
          ) : (
            <ul className="rounded-xl bg-popover">
              {others.map((season) => (
                <SeasonRow key={season.season_id} season={season} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </Page>
  )
}

function StartSeason({ year, lastFinished }: { year: number; lastFinished?: Season }) {
  return (
    <>
      <h2 className="text-[2.5rem] leading-11 font-extrabold tracking-[-0.02em]">Comece o Intercurso {year}</h2>
      <p className="max-w-110 text-base leading-[1.4375rem] text-muted-foreground">
        {lastFinished ? `A de ${lastFinished.year} foi encerrada. ` : ""}A nova temporada começa como rascunho: você escolhe as modalidades e as datas das inscrições.
      </p>
      <Button asChild size="lg" className="h-14 px-6.5">
        <Link href={href("seasonCreate")}>
          <Plus aria-hidden />
          Nova temporada
        </Link>
      </Button>
    </>
  )
}

function CurrentSeason({ season }: { season: Season }) {
  const badge = SEASON_STATUS_BADGES[season.status]
  return (
    <>
      <Badge variant={badge.variant}>{badge.label}</Badge>
      <h2 className="text-[2.5rem] leading-11 font-extrabold tracking-[-0.02em]">{season.name}</h2>
      <p className="max-w-110 text-base leading-[1.4375rem] text-muted-foreground">{getRegistrationPeriodLabel(season)}</p>
      <Button asChild size="lg" className="h-14 px-6.5">
        <Link href={href("season", { id: season.season_id })}>
          Abrir temporada
          <ArrowRight aria-hidden />
        </Link>
      </Button>
    </>
  )
}

function SeasonRow({ season }: { season: Season }) {
  const badge = SEASON_STATUS_BADGES[season.status]
  return (
    <li className="flex items-center gap-4 border-border px-5 py-4 not-first:border-t">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-base font-extrabold">{season.name}</span>
        <span className="type-small text-muted-foreground">{getRegistrationPeriodLabel(season)}</span>
      </span>
      <Badge variant={badge.variant}>{badge.label}</Badge>
      <Link href={href("season", { id: season.season_id })} aria-label={`Ver ${season.name}`} className="text-sm font-bold text-text-secondary hover:text-foreground">
        Ver
      </Link>
    </li>
  )
}
