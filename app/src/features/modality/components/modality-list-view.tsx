"use client"

import { useActiveSeason } from "@/features/season"
import { Page } from "@/shared/components/page"
import { ModalitiesSkeleton, ModalityList } from "./modality-list"

export function ModalityListView() {
    const season = useActiveSeason()
    const active = season.data ?? null

    return (
        <Page title="Modalidades" subtitle={`Os esportes ${active ? `do ${active.name}` : "do Intercurso"} e como cada time é montado`}>
            {season.isPending ? <ModalitiesSkeleton /> : <ModalityList seasonId={active?.season_id} />}
        </Page>
    )
}
