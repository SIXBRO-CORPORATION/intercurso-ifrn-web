"use client"

import type { ReactNode } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlert, Info, Minus, Plus } from "lucide-react"
import { useForm, useWatch, type Path } from "react-hook-form"
import { href } from "@/core/routes/route-registry"
import { cn } from "@/lib/utils"
import { FormField, formFieldClass, formLabelClass, sectionLabelClass } from "@/shared/components/form-field"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { GENDER_MODE_LABELS } from "../constants"
import { useCreateModality } from "../hooks/use-modality-mutations"
import { createModalityFormSchema, GENDER_MODES, SCORE_TYPES, TIEBREAK_MODES, type CreateModalityForm, type CreateModalityFormInput } from "../schemas/modality-schema"
import { parseModalityError } from "../utils/modality-error"
import { getStudentRuleSentence } from "../utils/modality-rules"

type Name = Path<CreateModalityFormInput>

const SCORE_LABELS = { GOALS: "Gols", POINTS: "Pontos", SETS: "Sets" } as const
const TIEBREAK_LABELS = { PENALTIES: "Pênaltis", OVERTIME: "Prorrogação", NONE: "Nenhum" } as const
const numberClass =
  "h-9 w-14 rounded-[0.625rem] bg-background px-2.5 text-center text-base font-extrabold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:ring-2 aria-invalid:ring-danger-text disabled:text-faint"
const segmentClass =
  "flex h-10 flex-1 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-bold whitespace-nowrap text-muted-foreground has-checked:bg-border-strong has-checked:text-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring"

function Section({ title, errors, children }: { title: string; errors: (string | undefined)[]; children: ReactNode }) {
  const messages = errors.filter((message): message is string => !!message)
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className={sectionLabelClass}>{title}</h2>
      <div className="rounded-lg bg-card">{children}</div>
      {messages.map((message) => (
        <p key={message} role="alert" className="flex items-center gap-1.5 type-small font-semibold text-danger-text">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {message}
        </p>
      ))}
    </section>
  )
}

function Row({ label, hint, children }: { label: ReactNode; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-16 items-center justify-between gap-4 border-border px-4.5 py-2.5 not-first:border-t">
      <span className="flex flex-col gap-0.5">
        <span className="type-body font-bold">{label}</span>
        {hint && <span className="type-small text-muted-foreground">{hint}</span>}
      </span>
      <span className="inline-flex items-center gap-2.5">{children}</span>
    </div>
  )
}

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
      tiebreak_mode: "PENALTIES",
      overtime_duration_minutes: "",
      points_per_set: "",
      final_set_points: "",
      sets_to_win: "",
    },
  })
  const { errors } = form.formState
  const values = useWatch({ control: form.control })
  const pending = create.isPending
  const failure = create.isError ? parseModalityError(create.error, "Não foi possível cadastrar a modalidade. Tente novamente.") : null
  // Erro de campo do formulário vence o devolvido pelo backend.
  const err = (name: Name) => (errors[name]?.message as string | undefined) ?? failure?.fields[name]
  const number = (name: Name, label: string) => (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      aria-label={label}
      className={numberClass}
      disabled={pending}
      aria-invalid={err(name) ? true : undefined}
      {...form.register(name)}
    />
  )

  const periods = Number(values.num_periods) || 0
  const setPeriods = (next: number) => form.setValue("num_periods", String(Math.max(1, next)), { shouldValidate: form.formState.isSubmitted })
  const asNumber = (value: unknown) => (value !== undefined && value !== "" && Number.isFinite(Number(value)) ? Number(value) : undefined)
  const sentence =
    asNumber(values.min_members) && asNumber(values.max_members)
      ? getStudentRuleSentence({
          name: values.name?.trim() ?? "",
          gender_mode: values.gender_mode ?? "MALE",
          min_members: asNumber(values.min_members) ?? 0,
          max_members: asNumber(values.max_members) ?? 0,
          min_male_members: asNumber(values.min_male_members),
          min_female_members: asNumber(values.min_female_members),
          num_periods: periods,
          period_durations_minutes: asNumber(values.period_durations_minutes),
          score_type: values.score_type,
          points_per_set: asNumber(values.points_per_set),
          sets_to_win: asNumber(values.sets_to_win),
        })
      : null

  return (
    <form
      noValidate
      className="flex flex-wrap items-start gap-8"
      onSubmit={form.handleSubmit((data) => create.mutate(data, { onSuccess: () => router.push(href("manageModalities")) }))}
    >
      <div className="flex min-w-0 flex-[2_1_32.5rem] flex-col gap-7">
        <FormField id="modality-name" label="Nome" required error={err("name")}>
          <input
            id="modality-name"
            className={formFieldClass}
            disabled={pending}
            placeholder="Futsal feminino"
            aria-invalid={err("name") ? true : undefined}
            aria-describedby="modality-name-error"
            {...form.register("name")}
          />
        </FormField>

        <fieldset className="flex flex-col gap-2.5">
          <legend className={cn(formLabelClass, "mb-2.5")}>Gênero</legend>
          <div className="flex rounded-full bg-card p-1">
            {GENDER_MODES.map((mode) => (
              <label key={mode} className={segmentClass}>
                <input type="radio" value={mode} disabled={pending} className="sr-only" {...form.register("gender_mode")} />
                {GENDER_MODE_LABELS[mode]}
              </label>
            ))}
          </div>
        </fieldset>

        <Section title="Equipe" errors={[err("min_members"), err("max_members"), err("min_male_members"), err("min_female_members")]}>
          <Row label="Integrantes por equipe">
            {number("min_members", "Mínimo de integrantes")}
            <span className="text-muted-foreground">a</span>
            {number("max_members", "Máximo de integrantes")}
          </Row>
          {values.gender_mode === "MIXED" && (
            <>
              <Row label="Mínimo de homens" hint="Cota exigida em cada equipe mista">
                {number("min_male_members", "Mínimo de homens")}
              </Row>
              <Row label="Mínimo de mulheres">{number("min_female_members", "Mínimo de mulheres")}</Row>
            </>
          )}
        </Section>

        <Section
          title="Como se joga"
          errors={[err("score_type"), err("num_periods"), err("period_durations_minutes"), err("points_per_set"), err("final_set_points"), err("sets_to_win"), err("tiebreak_mode"), err("overtime_duration_minutes")]}
        >
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-4 px-4.5 py-2.5">
            <span id="modality-score-label" className="type-body font-bold">
              Placar
            </span>
            <div role="radiogroup" aria-labelledby="modality-score-label" className="inline-flex rounded-full bg-card p-1">
              {SCORE_TYPES.map((type) => (
                <label key={type} className={segmentClass}>
                  <input type="radio" value={type} disabled={pending} className="sr-only" {...form.register("score_type")} />
                  {SCORE_LABELS[type]}
                </label>
              ))}
            </div>
          </div>
          <Row label="Tempos">
            <span className="inline-flex items-center gap-3">
              <button
                type="button"
                aria-label="Diminuir tempos"
                disabled={pending || periods <= 1}
                className="grid size-9 place-items-center rounded-full bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-faint"
                onClick={() => setPeriods(periods - 1)}
              >
                <Minus className="size-4" aria-hidden />
              </button>
              <output aria-label="Tempos" className="min-w-6 text-center text-[1.0625rem] font-extrabold tabular-nums">
                {periods}
              </output>
              <button
                type="button"
                aria-label="Aumentar tempos"
                disabled={pending}
                className="grid size-9 place-items-center rounded-full bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-faint"
                onClick={() => setPeriods(periods + 1)}
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </span>
          </Row>
          <Row label="Cada tempo">
            {number("period_durations_minutes", "Minutos de cada tempo")}
            <span className="type-small text-muted-foreground">min</span>
          </Row>
          {values.score_type !== "SETS" && (
            <>
              <div className="flex min-h-16 flex-wrap items-center justify-between gap-4 border-t border-border px-4.5 py-2.5">
                <span className="flex flex-col gap-0.5">
                  <span id="modality-tiebreak-label" className="type-body font-bold">
                    Empate no mata-mata
                  </span>
                  <span className="type-small text-muted-foreground">Nenhum: o desempate é em quadra e entra como ponto</span>
                </span>
                <div role="radiogroup" aria-labelledby="modality-tiebreak-label" className="inline-flex rounded-full bg-card p-1">
                  {TIEBREAK_MODES.map((mode) => (
                    <label key={mode} className={segmentClass}>
                      <input type="radio" value={mode} disabled={pending} className="sr-only" {...form.register("tiebreak_mode")} />
                      {TIEBREAK_LABELS[mode]}
                    </label>
                  ))}
                </div>
              </div>
              {values.tiebreak_mode === "OVERTIME" && (
                <Row label="Cada prorrogação" hint="Repete até desempatar">
                  {number("overtime_duration_minutes", "Minutos de cada prorrogação")}
                  <span className="type-small text-muted-foreground">min</span>
                </Row>
              )}
            </>
          )}
          {values.score_type === "SETS" && (
            <>
              <Row label="Pontos por set">{number("points_per_set", "Pontos por set")}</Row>
              <Row label="Pontos do set final">{number("final_set_points", "Pontos do set final")}</Row>
              <Row label="Sets para vencer">{number("sets_to_win", "Sets para vencer")}</Row>
            </>
          )}
        </Section>
      </div>

      <aside className="flex max-w-[23.75rem] min-w-0 flex-[1_1_18.75rem] flex-col gap-4">
        <section className="flex flex-col gap-3.5 rounded-2xl border border-border bg-popover p-6">
          <span className={sectionLabelClass}>O aluno vai ler</span>
          <p className={cn("text-[1.1875rem] leading-[1.625rem] font-extrabold", !sentence && "text-faint")}>
            {sentence ? `"${sentence}"` : "Preencha os integrantes para ver a regra."}
          </p>
          <span className="type-small text-muted-foreground">Aparece na inscrição da equipe e no convite.</span>
        </section>
        <p className="flex gap-2.5 rounded-lg bg-warning-soft px-4 py-3.5 text-sm leading-5 text-text-secondary">
          <Info className="mt-0.5 size-4.5 shrink-0 text-warning" aria-hidden />
          <span>Entra ativa e já pode ser escolhida na próxima temporada.</span>
        </p>
        {failure && !failure.fields.name && <InlineError>{failure.message}</InlineError>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Criando…" : "Criar modalidade"}
        </Button>
      </aside>
    </form>
  )
}
