"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import {
    getGenderModeLabel,
    isGenderCompatible,
    ModalityIcon,
    useModalities,
    type Modality,
} from "@/features/modality"
import { EmptyState, ErrorState } from "@/shared/components/request-states"
import { Skeleton } from "@/shared/components/ui/skeleton"
import type { TeamSummary } from "../schemas/team-schema"
import { modalityOptionLabel } from "../utils/create-team"

type Props = {
    seasonId?: string
    selectedId: string | null
    /** Equipes do usuário na temporada: a modalidade de cada uma fica indisponível. */
    myTeams: TeamSummary[]
    gender: "MALE" | "FEMALE" | null | undefined
    /** Equipes da temporada, para contar quantas já existem em cada modalidade; sem elas, a contagem some. */
    seasonTeams?: TeamSummary[]
    disabled?: boolean
    onSelect: (modality: Modality) => void
}

function getBlockReason(modality: Modality, myTeams: TeamSummary[], gender: Props["gender"]) {
    const team = myTeams.find((item) => item.modality_id === modality.modality_id)
    if (team) return `Você já está na ${team.name}`
    if (!isGenderCompatible(modality.gender_mode, gender)) return `Só para o gênero ${getGenderModeLabel(modality.gender_mode).toLowerCase()}`
    return null
}


export function CreateTeamModalityStep({ seasonId, selectedId, myTeams, gender, seasonTeams, disabled, onSelect }: Props) {
    const modalities = useModalities(seasonId)

    if (modalities.isPending) {
        return (
            <div role="status" aria-busy="true" className="flex flex-col gap-2.5">
                <span className="sr-only">Carregando modalidades…</span>
                {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton key={index} className="h-19 rounded-lg" aria-hidden />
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
        <div role="radiogroup" aria-label="Modalidade" className="flex flex-col gap-2.5">
            {active.map((modality) => {
                const reason = getBlockReason(modality, myTeams, gender)
                const selected = modality.modality_id === selectedId
                return (
                    <button
                        key={modality.modality_id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={disabled || reason !== null}
                        onClick={() => onSelect(modality)}
                        className={cn(
                            "flex w-full items-center gap-4 rounded-lg border-2 px-4.5 py-4 text-left outline-none transition focus-visible:ring-3 focus-visible:ring-ring",
                            reason
                                ? "border-transparent bg-card text-faint"
                                : selected
                                  ? "border-foreground bg-muted"
                                  : "border-transparent bg-muted enabled:hover:border-border-strong",
                        )}
                    >
                        <ModalityIcon name={modality.name} />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="truncate text-base leading-5 font-extrabold">{modality.name}</span>
                            <span className={cn("type-small font-semibold", !reason && "text-muted-foreground")}>{reason ?? modalityOptionLabel(modality, seasonTeams ? seasonTeams.filter((team) => team.modality_id === modality.modality_id).length : null)}</span>
                        </span>
                        {reason ? (
                            <span className="text-xs font-bold">Indisponível</span>
                        ) : (
                            <span
                                aria-hidden
                                className={cn("grid size-6.5 shrink-0 place-items-center rounded-full", selected ? "bg-primary text-primary-foreground" : "border-2 border-border-strong")}
                            >
                                {selected && <Check className="size-4" />}
                            </span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
