"use client"

import { useSearchParams } from "next/navigation"
import { RetroHighlight } from "@/features/retrospective"
import { useActiveSeason } from "@/features/season"
import { pageClass } from "@/shared/components/page"
import { EmptyState, ErrorState } from "@/shared/components/request-states"
import { MatchList } from "./match-list"
import { MatchListSkeleton } from "./match-list-skeleton"

export function MatchListView() {
  // Ler a URL aqui tira a tela do HTML estático: o menu pode carregar a temporada antes desta parte hidratar.
  useSearchParams()
  const season = useActiveSeason()
  if (season.isPending) return <MatchListSkeleton />
  if (season.data) return <MatchList season={season.data} />

  return (
    <div className={pageClass}>
      <h1 className="type-h1">Jogos</h1>
      {/* Temporada encerrada deixa de ser a ativa: é aqui que a retrospectiva aparece. */}
      <RetroHighlight />
      {season.isError ? (
        <ErrorState title="Não foi possível carregar a temporada." onRetry={() => season.refetch()} />
      ) : (
        <EmptyState title="Nenhuma temporada ativa." description="Os jogos aparecem aqui quando o Intercurso começar." />
      )}
    </div>
  )
}
