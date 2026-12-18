"use client"

import { useRef } from "react"
import { CircleAlert, X } from "lucide-react"
import { useWatch, type UseFormReturn } from "react-hook-form"
import { cn } from "@/lib/utils"
import type { Modality } from "@/features/modality"
import { Avatar } from "@/shared/components/ui/avatar"
import { Button } from "@/shared/components/ui/button"
import { fieldClass } from "@/shared/components/ui/field-class"
import { TEAM_NAME_MAX, TEAM_PHOTO_TYPES } from "../constants"
import type { CreateTeamForm } from "../schemas/team-schema"

export const CREATE_TEAM_FORM_ID = "create-team-form"

type Props = {
    form: UseFormReturn<CreateTeamForm>
    modality: Modality | null
    photoUrl: string | null
    photoError: string | null
    /** Recusa do servidor (ex.: nome já usado), exibida junto do nome. */
    submitError: string | null
    /** Aviso de nome já usado na modalidade, com a sugestão de outro. */
    nameConflict?: string | null
    disabled: boolean
    onPhotoSelect: (file: File | undefined) => void
    onPhotoRemove: () => void
    onSubmit: (values: CreateTeamForm) => void
}

function CameraPlus() {
    return (
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-7">
            <path d="M4 8h3l2-2.5h5M20 12v7H4V8" />
            <circle cx="12" cy="13" r="3.5" />
            <path d="M19 3v5M16.5 5.5h5" />
        </svg>
    )
}

export function CreateTeamDetailsStep({ form, modality, photoUrl, photoError, submitError, nameConflict, disabled, onPhotoSelect, onPhotoRemove, onSubmit }: Props) {
    const fileInput = useRef<HTMLInputElement>(null)
    const name = useWatch({ control: form.control, name: "name" }).trim()
    const error = form.formState.errors.name?.message ?? nameConflict ?? submitError

    return (
        <form id={CREATE_TEAM_FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
            <div className="flex items-center gap-5">
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => fileInput.current?.click()}
                    aria-label={photoUrl ? "Trocar foto do time" : "Adicionar foto do time"}
                    className={cn(
                        "flex size-28 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-full text-text-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring",
                        !photoUrl && "border-2 border-dashed border-border-strong",
                    )}
                >
                    {photoUrl ? (
                        <Avatar src={photoUrl} className="size-full" />
                    ) : (
                        <>
                            <CameraPlus />
                            <span className="text-xs font-bold">Foto do time</span>
                        </>
                    )}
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
                <div className="flex flex-col items-start gap-2">
                    <span className="type-small text-muted-foreground">Opcional. Dá para trocar depois. JPG ou PNG até 5 MB.</span>
                    {photoError && (
                        <span role="alert" className="type-small font-semibold text-danger-text">
                            {photoError}
                        </span>
                    )}
                    {photoUrl && (
                        <Button type="button" variant="secondary" size="sm" disabled={disabled} onClick={onPhotoRemove}>
                            <X aria-hidden /> Remover foto
                        </Button>
                    )}
                </div>
            </div>

            <div className="flex flex-col gap-2">
                <label htmlFor="team-name" className="type-small font-bold text-text-secondary">
                    Nome da equipe
                </label>
                <input
                    id="team-name"
                    type="text"
                    autoComplete="off"
                    maxLength={TEAM_NAME_MAX}
                    disabled={disabled}
                    aria-invalid={error ? true : undefined}
                    aria-describedby="team-name-help"
                    className={cn(fieldClass, "text-[1.0625rem] font-bold aria-invalid:border-destructive")}
                    {...form.register("name")}
                />
                {error ? (
                    <span id="team-name-help" role="alert" className="type-small flex items-center gap-1.5 font-semibold text-danger-text">
                        <CircleAlert className="size-4 shrink-0" aria-hidden />
                        {error}
                    </span>
                ) : (
                    <span id="team-name-help" className="type-small text-muted-foreground">
                        É assim que vai aparecer no placar e na tabela.
                    </span>
                )}
            </div>

            <div className="flex flex-col gap-2.5">
                <span className="text-xs font-extrabold tracking-[0.1em] text-faint uppercase">Prévia no placar</span>
                <div className="flex items-center gap-3 rounded-lg bg-muted px-4 py-3.5">
                    <Avatar name={name || undefined} src={photoUrl} />
                    <span className="flex min-w-0 flex-1 flex-col">
                        <span className={cn("truncate font-extrabold", !name && "text-faint")}>{name || "Nome da equipe"}</span>
                        <span className="type-small truncate font-semibold text-muted-foreground">
                            {modality ? `${modality.name}, Grupo a definir` : "Escolha a modalidade"}
                        </span>
                    </span>
                    <span className="font-extrabold text-faint">0</span>
                </div>
            </div>
        </form>
    )
}
