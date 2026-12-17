"use client"

import { EmptyState, ErrorState } from "@/shared/components/request-states"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { useModalities } from "../hooks/use-modalities"
import { ModalityCard } from "./modality-card"

const GRID = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"

export function ModalitiesSkeleton() {
    return (
        <div role="status" aria-busy="true">
            <span className="sr-only">Carregando modalidades…</span>
            <div aria-hidden className={GRID}>
                {Array.from({ length: 6 }, (_, index) => (
                    <div key={index} className="flex flex-col gap-4 rounded-xl bg-card p-6">
                        <Skeleton className="size-12 rounded-full" />
                        <Skeleton className="h-5 w-1/2" />
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="mt-4 h-4 w-20" />
                    </div>
                ))}
            </div>
        </div>
    )
}

export function ModalityList({ seasonId }: { seasonId?: string }) {
    const modalities = useModalities(seasonId)

    if (modalities.isPending) return <ModalitiesSkeleton />
    if (!modalities.data) {
        return (
            <ErrorState
                title="Não foi possível carregar as modalidades."
                description="Verifique sua conexão e tente de novo."
                onRetry={() => modalities.refetch()}
            />
        )
    }
    if (modalities.data.length === 0) {
        return <EmptyState title="Nenhuma modalidade ativa." description="Ainda não há modalidades abertas para esta temporada." />
    }

    return (
        <ul className={GRID}>
            {modalities.data.map((modality) => (
                <li key={modality.modality_id}>
                    <ModalityCard modality={modality} />
                </li>
            ))}
        </ul>
    )
}
