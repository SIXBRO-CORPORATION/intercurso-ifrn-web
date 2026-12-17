"use client"

import Link from "next/link"
import { ChevronRight, Plus } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { SEASON_STATUS_BADGES } from "../constants"
import { useSeasons } from "../hooks/use-seasons"
import { getRegistrationPeriodLabel } from "../utils/registration-period"

export function SeasonList() {
  return (
    <Page
      title="Temporadas"
      actions={
        <Button asChild>
          <Link href={href("seasonCreate")}>
            <Plus aria-hidden />
            Nova temporada
          </Link>
        </Button>
      }
    >
      <SeasonListContent />
    </Page>
  )
}

function SeasonListContent() {
  const seasons = useSeasons()

  if (seasons.isPending) return <ListSkeleton label="Carregando temporadas…" />
  if (!seasons.data) {
    return (
      <ErrorState
        title="Não foi possível carregar as temporadas."
        description="Verifique sua conexão e tente de novo."
        onRetry={() => seasons.refetch()}
      />
    )
  }
  if (seasons.data.length === 0) {
    return <EmptyState title="Nenhuma temporada cadastrada." description="As temporadas criadas aparecem aqui." />
  }

  return (
    <Card asChild>
      <ul className="divide-y divide-border px-6 py-2">
        {seasons.data.map((season) => {
          const badge = SEASON_STATUS_BADGES[season.status]
          return (
            <li key={season.season_id}>
              <Link
                href={href("season", { id: season.season_id })}
                className="flex min-h-18 items-center gap-4 py-3 outline-none hover:text-text-secondary focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <div className="min-w-0 flex-1">
                  <p className="type-h3 truncate">
                    {season.name} <span className="text-muted-foreground">{season.year}</span>
                  </p>
                  <p className="type-small text-muted-foreground">{getRegistrationPeriodLabel(season)}</p>
                </div>
                <Badge variant={badge.variant}>{badge.label}</Badge>
                <ChevronRight aria-hidden className="size-5 text-faint" />
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
