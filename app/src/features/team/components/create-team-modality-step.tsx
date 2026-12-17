"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { getGenderModeLabel, getTeamSizeLabel, isGenderCompatible, useModalities, type Modality } from "@/features/modality"
import { EmptyState, ErrorState } from "@/shared/components/request-states"
import { Avatar } from "@/shared/components/ui/avatar"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"

type Props = {
    seasonId?: string
    selectedId: string | null
    takenModalityIds: string[]
    gender: "MALE" | "FEMALE" | null | undefined
    onSelect: (modality: Modality) => void
}

function getBlockReason(modality: Modality, takenModalityIds: string[], gender: Props["gender"]) {
    if (takenModalityIds.includes(modality.modality_id)) return "Você já tem uma equipe nesta modalidade."
    if (!isGenderCompatible(modality.gender_mode, gender)) return "Indisponível para o seu perfil."
    return null
}

export function CreateTeamModalityStep({ seasonId, selectedId, takenModalityIds, gender, onSelect }: Props) {
    const modalities = useModalities(seasonId)

    if (modalities.isPending) {
        return (
            <div role="status" aria-busy="true" className="grid gap-3 sm:grid-cols-2">
                <span className="sr-only">Carregando modalidades…</span>
                {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton key={index} className="h-18 rounded-lg" aria-hidden />
                ))}
            </div>
        )
    }
    if (!modalities.data) {
        return (
            <ErrorState
                title="Não foi possível carregar as modalidades."
                description="Verifique sua conexão e tente de novo."
                onRetry={() => modalities.refetch()}
            />
        )
    }

    const active = modalities.data.filter((modality) => modality.active)
    if (active.length === 0) return <EmptyState title="Nenhuma modalidade ativa nesta temporada." />

    return (
        <div role="radiogroup" aria-label="Modalidade" className="grid gap-3 sm:grid-cols-2">
            {active.map((modality) => {
                const reason = getBlockReason(modality, takenModalityIds, gender)
                const selected = modality.modality_id === selectedId
                return (
                    <button
                        key={modality.modality_id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={reason !== null}
                        onClick={() => onSelect(modality)}
                        className={cn(
                            "flex min-h-18 items-center gap-3.5 rounded-lg border-2 px-4.5 py-4 text-left outline-none transition focus-visible:ring-3 focus-visible:ring-ring",
                            selected ? "border-foreground bg-muted" : "border-transparent bg-muted enabled:hover:border-border-strong",
                            reason && "bg-card text-faint",
                        )}
                    >
                        <Avatar name={modality.name} src={resolvePhotoSrc(modality.photo)} className={cn(reason && "opacity-50")} />
                        <span className="min-w-0 flex-1">
                            <span className="type-h3 block truncate">{modality.name}</span>
                            <span className={cn("type-small block", !reason && "text-muted-foreground")}>
                                {reason ?? `${getGenderModeLabel(modality.gender_mode)}, ${getTeamSizeLabel(modality)}`}
                            </span>
                        </span>
                        {!reason && (
                            <span className={cn("grid size-6.5 shrink-0 place-items-center rounded-full", selected ? "bg-primary text-primary-foreground" : "border-2 border-border-strong")}>
                                {selected && <Check className="size-4" aria-hidden />}
                            </span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
