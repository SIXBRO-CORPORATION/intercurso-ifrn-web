"use client"

import { useState, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Clock, LoaderCircle } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { useAuth } from "@/features/auth/contexts/auth-context"
import type { Modality } from "@/features/modality"
import { useRegistrationOpen, type Season } from "@/features/season"
import { Page } from "@/shared/components/page"
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import { useCreateTeam } from "../hooks/use-create-team"
import { createTeamFormSchema, type CreatedTeam, type CreateTeamForm, type TeamSummary } from "../schemas/team-schema"
import { useTeams } from "../hooks/use-teams"
import { nameConflictMessage, parseCreateTeamError, validateTeamPhoto } from "../utils/create-team"
import { CREATE_TEAM_FORM_ID, CreateTeamDetailsStep } from "./create-team-details-step"
import { CreateTeamInviteStep } from "./create-team-invite-step"
import { CreateTeamModalityStep } from "./create-team-modality-step"

type Photo = { file: File; url: string }
type Props = { season: Season; myTeams: TeamSummary[]; onClose: () => void }

const BACK_LABEL = "Você"

function StepCard({ number, title, className, children }: { number: number; title: string; className: string; children: ReactNode }) {
    return (
        <section aria-labelledby={`create-team-step-${number}`} className={`flex min-w-0 flex-col gap-5 rounded-2xl bg-card p-7 ${className}`}>
            <h2 id={`create-team-step-${number}`} className="inline-flex items-center gap-2.5 type-h3">
                <span aria-hidden className="grid size-7 place-items-center rounded-full bg-primary text-[0.8125rem] font-extrabold text-primary-foreground">
                    {number}
                </span>
                {title}
            </h2>
            {children}
        </section>
    )
}

/** Nova equipe em uma página só: modalidade ao lado de nome e foto; depois de criada, o convite. */
export function CreateTeamView({ season, myTeams, onClose }: Props) {
    const { user } = useAuth()
    const create = useCreateTeam()
    const registrationOpen = useRegistrationOpen(season)
    const form = useForm<CreateTeamForm>({ resolver: zodResolver(createTeamFormSchema), defaultValues: { name: "" } })

    const seasonTeams = useTeams({ seasonId: season.season_id })
    const typedName = useWatch({ control: form.control, name: "name" })
    const [modality, setModality] = useState<Modality | null>(null)
    const [photo, setPhoto] = useState<Photo | null>(null)
    const [photoError, setPhotoError] = useState<string | null>(null)
    const [created, setCreated] = useState<CreatedTeam | null>(null)

    function discardPhoto() {
        if (photo) URL.revokeObjectURL(photo.url)
        setPhoto(null)
    }

    function close() {
        discardPhoto()
        onClose()
    }

    function selectPhoto(file: File | undefined) {
        if (!file) return
        const error = validateTeamPhoto(file)
        setPhotoError(error)
        if (error) return
        discardPhoto()
        setPhoto({ file, url: URL.createObjectURL(file) })
    }

    const nameConflict = modality
        ? nameConflictMessage(typedName ?? "", modality.name, (seasonTeams.data ?? []).filter((team) => team.modality_id === modality.modality_id).map((team) => team.name))
        : null

    function submit({ name }: CreateTeamForm) {
        if (!modality || !registrationOpen || nameConflict) return
        create.mutate({ name, modalityId: modality.modality_id, photo: photo?.file }, { onSuccess: setCreated })
    }

    if (created && modality) {
        return (
            <Page title="Chamar o time" back={{ label: BACK_LABEL, onClick: close }}>
                <CreateTeamInviteStep team={created} modality={modality} ownerName={user?.name} registrationEnd={season.registration_end_date} />
            </Page>
        )
    }

    const pending = create.isPending

    return (
        <Page title="Nova equipe" back={{ label: BACK_LABEL, onClick: close }}>
            {!registrationOpen && (
                <Alert variant="warning">
                    <Clock aria-hidden />
                    <AlertTitle>As inscrições foram encerradas.</AlertTitle>
                    <AlertDescription>Não é mais possível criar equipes nesta temporada.</AlertDescription>
                </Alert>
            )}
            <div className="flex flex-wrap items-start gap-6">
                <StepCard number={1} title="Modalidade" className="flex-[1_1_26.25rem]">
                    <p className="-mt-2 text-muted-foreground">Uma equipe por modalidade. Dá para estar em mais de uma.</p>
                    <CreateTeamModalityStep
                        seasonId={season.season_id}
                        selectedId={modality?.modality_id ?? null}
                        myTeams={myTeams}
                        gender={user?.gender}
                        seasonTeams={seasonTeams.data}
                        disabled={pending}
                        onSelect={setModality}
                    />
                </StepCard>
                <StepCard number={2} title="Nome e foto" className="flex-[1_1_23.75rem]">
                    <CreateTeamDetailsStep
                        form={form}
                        modality={modality}
                        photoUrl={photo?.url ?? null}
                        photoError={photoError}
                        submitError={create.isError ? parseCreateTeamError(create.error) : null}
                        nameConflict={nameConflict}
                        disabled={pending}
                        onPhotoSelect={selectPhoto}
                        onPhotoRemove={() => {
                            discardPhoto()
                            setPhotoError(null)
                        }}
                        onSubmit={submit}
                    />
                </StepCard>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-4">
                {pending ? (
                    <span role="status" className="inline-flex h-13 items-center gap-2 rounded-full bg-muted px-7 text-base font-bold text-text-secondary">
                        <LoaderCircle className="size-4.5 motion-safe:animate-spin" aria-hidden />
                        Criando equipe
                    </span>
                ) : (
                    <>
                        <span className="type-small text-faint">Você vira o responsável e já pode chamar o time.</span>
                        <Button type="submit" form={CREATE_TEAM_FORM_ID} size="lg" className="px-8" disabled={!modality || !registrationOpen || !!nameConflict}>
                            Criar equipe
                        </Button>
                    </>
                )}
            </div>
        </Page>
    )
}
