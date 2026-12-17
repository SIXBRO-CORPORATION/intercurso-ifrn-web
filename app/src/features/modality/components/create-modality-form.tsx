"use client"

import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch, type FieldErrors, type Path } from "react-hook-form"
import { href } from "@/core/routes/route-registry"
import { cn } from "@/lib/utils"
import { Alert, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { fieldClass } from "@/shared/components/ui/field-class"
import { GENDER_MODE_LABELS, SCORE_TYPE_LABELS } from "../constants"
import { useCreateModality } from "../hooks/use-modality-mutations"
import { createModalityFormSchema, GENDER_MODES, SCORE_TYPES, type CreateModalityForm, type CreateModalityFormInput } from "../schemas/modality-schema"
import { parseModalityError } from "../utils/modality-error"

const labelClass = "type-small font-semibold text-text-secondary"
type Name = Path<CreateModalityFormInput>

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && !error && <p className="type-small text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="type-small text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}

const message = (errors: FieldErrors<CreateModalityFormInput>, name: Name) => (errors[name]?.message as string | undefined)

export function CreateModalityForm() {
  const router = useRouter()
  const create = useCreateModality()
  const form = useForm<CreateModalityFormInput, unknown, CreateModalityForm>({
    resolver: zodResolver(createModalityFormSchema),
    defaultValues: {
      name: "",
      min_members: "",
      max_members: "",
      gender_mode: "MALE",
      min_male_members: "",
      min_female_members: "",
      num_periods: "2",
      period_durations_minutes: "",
      score_type: "GOALS",
      points_per_set: "",
      final_set_points: "",
      sets_to_win: "",
    },
  })
  const { errors } = form.formState
  const genderMode = useWatch({ control: form.control, name: "gender_mode" })
  const scoreType = useWatch({ control: form.control, name: "score_type" })
  const pending = create.isPending
  const failure = create.isError ? parseModalityError(create.error, "Não foi possível cadastrar a modalidade. Tente novamente.") : null
  const input = (name: Name, id: string, type = "number") => (
    <input
      id={id}
      type={type}
      inputMode={type === "number" ? "numeric" : undefined}
      className={fieldClass}
      disabled={pending}
      aria-invalid={errors[name] || failure?.fields[name] ? true : undefined}
      aria-describedby={`${id}-error`}
      {...form.register(name)}
    />
  )
  // Erro de campo do formulário vence o devolvido pelo backend.
  const err = (name: Name) => message(errors, name) ?? failure?.fields[name]

  return (
    <form
      noValidate
      className="max-w-2xl space-y-4"
      onSubmit={form.handleSubmit((values) => create.mutate(values, { onSuccess: () => router.push(href("manageModalities")) }))}
    >
      <Card className="space-y-4 p-4">
        <h2 className="type-h3">Dados</h2>
        <Field id="modality-name" label="Nome" error={err("name")}>
          {input("name", "modality-name", "text")}
        </Field>
        <fieldset className="space-y-1.5">
          <legend className={labelClass}>Gênero</legend>
          <div className="flex flex-wrap gap-2">
            {GENDER_MODES.map((mode) => (
              <label
                key={mode}
                className={cn(
                  "flex h-9 cursor-pointer items-center rounded-full px-4 text-sm font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring",
                  genderMode === mode ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-selected",
                )}
              >
                <input type="radio" value={mode} disabled={pending} className="sr-only" {...form.register("gender_mode")} />
                {GENDER_MODE_LABELS[mode]}
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card className="space-y-4 p-4">
        <h2 className="type-h3">Tamanho da equipe</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="modality-min" label="Mínimo de jogadores" error={err("min_members")}>
            {input("min_members", "modality-min")}
          </Field>
          <Field id="modality-max" label="Máximo de jogadores" error={err("max_members")}>
            {input("max_members", "modality-max")}
          </Field>
        </div>
        {genderMode === "MIXED" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="modality-male" label="Mínimo de homens" error={err("min_male_members")} hint="Cota exigida em cada equipe mista.">
              {input("min_male_members", "modality-male")}
            </Field>
            <Field id="modality-female" label="Mínimo de mulheres" error={err("min_female_members")}>
              {input("min_female_members", "modality-female")}
            </Field>
          </div>
        )}
      </Card>

      <Card className="space-y-4 p-4">
        <h2 className="type-h3">Partida</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="modality-periods" label="Períodos" error={err("num_periods")}>
            {input("num_periods", "modality-periods")}
          </Field>
          <Field id="modality-duration" label="Duração do período (min)" error={err("period_durations_minutes")}>
            {input("period_durations_minutes", "modality-duration")}
          </Field>
        </div>
        <Field id="modality-score" label="Pontuação" error={err("score_type")}>
          <select id="modality-score" className={fieldClass} disabled={pending} {...form.register("score_type")}>
            {SCORE_TYPES.map((type) => (
              <option key={type} value={type}>
                {SCORE_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>
        {scoreType === "SETS" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="modality-set-points" label="Pontos por set" error={err("points_per_set")}>
              {input("points_per_set", "modality-set-points")}
            </Field>
            <Field id="modality-final-points" label="Pontos do set final" error={err("final_set_points")}>
              {input("final_set_points", "modality-final-points")}
            </Field>
            <Field id="modality-sets-to-win" label="Sets para vencer" error={err("sets_to_win")}>
              {input("sets_to_win", "modality-sets-to-win")}
            </Field>
          </div>
        )}
      </Card>

      {failure && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>{failure.message}</AlertTitle>
        </Alert>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Cadastrando…" : "Cadastrar modalidade"}
        </Button>
      </div>
    </form>
  )
}
