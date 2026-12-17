"use client"

import { useRef } from "react"
import { Camera, X } from "lucide-react"
import { useWatch, type UseFormReturn } from "react-hook-form"
import { cn } from "@/lib/utils"
import { getTeamSizeLabel, type Modality } from "@/features/modality"
import { Avatar } from "@/shared/components/ui/avatar"
import { Button } from "@/shared/components/ui/button"
import { fieldClass } from "@/shared/components/ui/field-class"
import { TEAM_NAME_MAX, TEAM_PHOTO_TYPES } from "../constants"
import type { CreateTeamForm } from "../schemas/team-schema"

export const CREATE_TEAM_FORM_ID = "create-team-form"

type Props = {
    form: UseFormReturn<CreateTeamForm>
    modality: Modality
    seasonName: string
    photoUrl: string | null
    photoError: string | null
    /** Recusa do servidor (ex.: nome já usado), exibida junto do nome. */
    submitError: string | null
    disabled: boolean
    onPhotoSelect: (file: File | undefined) => void
    onPhotoRemove: () => void
    onSubmit: (values: CreateTeamForm) => void
}

export function CreateTeamDetailsStep({
    form,
    modality,
    seasonName,
    photoUrl,
    photoError,
    submitError,
    disabled,
    onPhotoSelect,
    onPhotoRemove,
    onSubmit,
}: Props) {
    const fileInput = useRef<HTMLInputElement>(null)
    const name = useWatch({ control: form.control, name: "name" })
    const error = form.formState.errors.name?.message ?? submitError

    return (
        <form id={CREATE_TEAM_FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
            <div className="flex items-center gap-5 max-sm:flex-col max-sm:text-center">
                <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    aria-label={photoUrl ? "Trocar foto da equipe" : "Adicionar foto da equipe"}
                    className="shrink-0 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
                >
                    <Avatar className={cn("size-28", !photoUrl && "border-2 border-dashed border-border-strong bg-muted")} src={photoUrl}>
                        {photoUrl ? undefined : <Camera className="size-7" aria-hidden />}
                    </Avatar>
                </button>
                <input
                    ref={fileInput}
                    type="file"
                    accept={TEAM_PHOTO_TYPES.join(",")}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden
                    onChange={(event) => {
                        onPhotoSelect(event.target.files?.[0])
                        event.target.value = ""
                    }}
                />
                <div className="flex flex-col items-start gap-1 max-sm:items-center">
                    <p className="type-h3">Foto do time</p>
                    <p className="type-small text-muted-foreground">Opcional. PNG, JPG ou WEBP até 5 MB.</p>
                    {photoUrl && (
                        <Button type="button" variant="secondary" size="sm" className="mt-2" onClick={onPhotoRemove}>
                            <X aria-hidden /> Remover
                        </Button>
                    )}
                    {photoError && (
                        <p role="alert" className="type-small text-danger-text">
                            {photoError}
                        </p>
                    )}
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="team-name" className="font-bold">
                        Nome da equipe
                    </label>
                    <span className="type-small text-faint tabular-nums" aria-hidden>
                        {name.length}/{TEAM_NAME_MAX}
                    </span>
                </div>
                <input
                    id="team-name"
                    type="text"
                    autoComplete="off"
                    maxLength={TEAM_NAME_MAX}
                    disabled={disabled}
                    aria-invalid={error ? true : undefined}
                    aria-describedby="team-name-help"
                    className={cn(fieldClass, "text-[1.0625rem] font-bold")}
                    {...form.register("name")}
                />
                <p id="team-name-help" role={error ? "alert" : undefined} className={cn("type-small", error ? "text-danger-text" : "text-muted-foreground")}>
                    {error ?? "É assim que vai aparecer no placar e na tabela."}
                </p>
            </div>

            <div className="space-y-2.5">
                <p className="type-overline text-faint">Prévia no placar</p>
                <div className="flex items-center gap-3 rounded-lg bg-muted px-4.5 py-3.5">
                    <Avatar name={name || undefined} src={photoUrl} />
                    <span className="min-w-0 flex-1">
                        <span className={cn("type-h3 block truncate", !name.trim() && "text-faint")}>{name.trim() || "Nome da equipe"}</span>
                        <span className="type-small block font-semibold text-muted-foreground">
                            {modality.name}, {seasonName}, {getTeamSizeLabel(modality)}
                        </span>
                    </span>
                    <span className="text-[1.375rem] font-extrabold">0</span>
                </div>
            </div>

            <p className="type-small text-center text-muted-foreground">Você vira o responsável e já pode chamar o time.</p>
        </form>
    )
}
