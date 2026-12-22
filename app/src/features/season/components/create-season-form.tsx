"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { addYears, format } from "date-fns"
import { CalendarDays, Check, FileText, Plus, RotateCcw } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { href } from "@/core/routes/route-registry"
import { getGenderModeLabel, useAllModalities, type Modality } from "@/features/modality"
import { cn } from "@/lib/utils"
import { FormField, formFieldClass, formLabelClass, sectionLabelClass } from "@/shared/components/form-field"
import { ErrorState, InlineError, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { useCreateSeason, useSeason, useSeasons } from "../hooks/use-seasons"
import { createSeasonFormSchema, type CreateSeasonForm, type CreateSeasonFormInput, type SeasonDetail } from "../schemas/season-schema"
import { parseCreateSeasonError, RULES_DOCUMENT_ACCEPT, validateRulesDocument } from "../utils/create-season"
import { shortDateTime } from "../utils/season-overview"

/** "5 a 10, misto, mín. 2 de cada" */
function modalityRule(modality: Modality) {
  const size = modality.min_members === modality.max_members ? `${modality.max_members}` : `${modality.min_members} a ${modality.max_members}`
  const parts = [size, getGenderModeLabel(modality.gender_mode).toLowerCase()]
  const male = modality.min_male_members ?? 0
  const female = modality.min_female_members ?? 0
  if (modality.gender_mode === "MIXED" && (male || female)) parts.push(male === female ? `mín. ${male} de cada` : `mín. ${male} homens e ${female} mulheres`)
  return parts.join(", ")
}

function DateInput({ id, disabled, invalid, ...props }: React.ComponentProps<"input"> & { invalid: boolean }) {
  return (
    <div className="relative">
      <CalendarDays aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground" />
      <input
        id={id}
        type="datetime-local"
        className={cn(formFieldClass, "pl-11")}
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={`${id}-error`}
        {...props}
      />
    </div>
  )
}

const BLANK_DEFAULTS: CreateSeasonFormInput = {
  name: "",
  year: String(new Date().getFullYear()),
  modality_ids: [],
  open_immediately: false,
  registration_start_date: "",
  registration_end_date: "",
}

/** Mesma data um ano depois, no formato do campo; vazio se já passou (o backend recusa abertura no passado). */
function nextYearDate(value: string | null | undefined) {
  const date = value ? addYears(new Date(value), 1) : null
  return date && !Number.isNaN(date.getTime()) && date > new Date() ? format(date, "yyyy-MM-dd'T'HH:mm") : ""
}

/** Valores iniciais copiados da temporada anterior: nome e ano seguintes, modalidades ainda ativas e datas um ano depois. */
function copyDefaults(previous: SeasonDetail, activeIds: Set<string>): CreateSeasonFormInput {
  const year = Math.max(new Date().getFullYear(), previous.year + 1)
  const name = previous.name.includes(String(previous.year)) ? previous.name.replace(String(previous.year), String(year)) : `Intercurso ${year}`
  return {
    name,
    year: String(year),
    modality_ids: previous.modality_ids.filter((id) => activeIds.has(id)),
    open_immediately: false,
    registration_start_date: nextYearDate(previous.registration_start_date),
    registration_end_date: nextYearDate(previous.registration_end_date),
  }
}

/** Carrega a temporada mais recente para copiá-la; sem ela (ou se falhar), o formulário começa em branco. */
export function CreateSeasonForm() {
  const seasons = useSeasons()
  const modalities = useAllModalities()
  const latest = seasons.data?.reduce<(typeof seasons.data)[number] | undefined>((best, season) => (!best || season.year > best.year ? season : best), undefined)
  const previous = useSeason(latest?.season_id ?? "", !!latest)
  const [fromScratch, setFromScratch] = useState(false)

  const loading = seasons.isPending || modalities.isPending || (!!latest && previous.isPending)
  if (loading) return <ListSkeleton label="Carregando modalidades…" count={3} />

  const source = !fromScratch && previous.data && modalities.data ? previous.data : null
  const defaults = source && modalities.data ? copyDefaults(source, new Set(modalities.data.filter((modality) => modality.active).map((modality) => modality.modality_id))) : BLANK_DEFAULTS
  return <SeasonFormBody key={source?.season_id ?? "blank"} defaults={defaults} copiedFrom={source?.name} onStartOver={() => setFromScratch(true)} />
}

function SeasonFormBody({ defaults, copiedFrom, onStartOver }: { defaults: CreateSeasonFormInput; copiedFrom?: string; onStartOver: () => void }) {
  const router = useRouter()
  const modalities = useAllModalities()
  const create = useCreateSeason()
  const [document, setDocument] = useState<File | null>(null)
  const [documentError, setDocumentError] = useState<string | null>(null)

  const form = useForm<CreateSeasonFormInput, unknown, CreateSeasonForm>({
    resolver: zodResolver(createSeasonFormSchema),
    defaultValues: defaults,
  })
  const [openImmediately, selectedIds, start, end] = useWatch({
    control: form.control,
    name: ["open_immediately", "modality_ids", "registration_start_date", "registration_end_date"],
  })
  const { errors } = form.formState
  const pending = create.isPending

  if (modalities.isPending) return <ListSkeleton label="Carregando modalidades…" count={3} />
  if (modalities.isError) {
    return <ErrorState title="Não foi possível carregar as modalidades." onRetry={() => modalities.refetch()} />
  }
  const active = modalities.data.filter((modality) => modality.active)
  const selected = active.filter((modality) => selectedIds.includes(modality.modality_id))

  const onSubmit = (values: CreateSeasonForm) => {
    if (documentError) return
    create.mutate({ ...values, rules_document: document }, { onSuccess: (season) => router.push(href("season", { id: season.season_id })) })
  }

  const timeline = [
    ...(openImmediately ? [] : [{ label: "Rascunho", detail: "Só monitores veem, a partir de hoje" }]),
    { label: "Inscrições abertas", detail: openImmediately ? "Abrem assim que criar" : shortDateTime(start) ? `${shortDateTime(start)}, abre sozinho` : "Data a definir" },
    { label: "Inscrições fechadas", detail: shortDateTime(end) ? `${shortDateTime(end)}, fecha sozinho` : "Data a definir" },
  ]

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-wrap items-start gap-8">
      <div className="flex min-w-0 flex-[2_1_35rem] flex-col gap-7">
        {copiedFrom && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-card px-4.5 py-4">
            <RotateCcw className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1 type-body text-text-secondary">
              Copiado de <b className="text-foreground">{copiedFrom}</b>: modalidades e datas um ano depois.
            </span>
            <button type="button" className="text-sm font-bold text-text-secondary hover:text-foreground" onClick={onStartOver}>
              Começar do zero
            </button>
          </div>
        )}
        <div className="flex flex-wrap gap-4">
          <FormField id="season-name" label="Nome" required error={errors.name?.message} className="flex-[1_1_70%]">
            <input
              id="season-name"
              className={formFieldClass}
              disabled={pending}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby="season-name-error"
              placeholder="Intercurso 2027"
              {...form.register("name")}
            />
          </FormField>
          <FormField id="season-year" label="Ano" required error={errors.year?.message} className="flex-[1_1_20%]">
            <input
              id="season-year"
              type="number"
              inputMode="numeric"
              className={formFieldClass}
              disabled={pending}
              aria-invalid={errors.year ? true : undefined}
              aria-describedby="season-year-error"
              {...form.register("year")}
            />
          </FormField>
        </div>

        <div className="flex flex-wrap gap-4">
          {!openImmediately && (
            <FormField id="season-start" label="Inscrições abrem" required error={errors.registration_start_date?.message} className="flex-[1_1_14rem]">
              <DateInput id="season-start" disabled={pending} invalid={!!errors.registration_start_date} {...form.register("registration_start_date")} />
            </FormField>
          )}
          <FormField id="season-end" label="Fecham" required error={errors.registration_end_date?.message} className="flex-[1_1_14rem]">
            <DateInput id="season-end" disabled={pending} invalid={!!errors.registration_end_date} {...form.register("registration_end_date")} />
          </FormField>
        </div>

        <label className="flex cursor-pointer items-center gap-4 rounded-lg bg-card px-4.5 py-4 has-focus-visible:ring-3 has-focus-visible:ring-ring">
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="type-body font-bold">Abrir as inscrições assim que criar</span>
            <span className="type-small text-muted-foreground">Pula o rascunho e avisa o campus na hora.</span>
          </span>
          <input type="checkbox" role="switch" className="peer sr-only" disabled={pending} {...form.register("open_immediately")} />
          <span
            aria-hidden
            className="relative h-7 w-12 shrink-0 rounded-full bg-border-strong transition peer-checked:bg-live after:absolute after:top-0.75 after:left-0.75 after:size-5.5 after:rounded-full after:bg-muted-foreground after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-foreground"
          />
        </label>

        <div className="flex flex-col gap-2">
          <span className={formLabelClass}>Regulamento</span>
          <div className="flex min-h-14 flex-wrap items-center gap-3 rounded-[0.875rem] bg-muted px-4.5 py-2">
            <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className={cn("min-w-0 flex-1 truncate type-body font-bold", !document && "text-muted-foreground")}>{document?.name ?? "Nenhum arquivo"}</span>
            <span className="type-small text-muted-foreground">PDF ou DOCX, até 10 MB</span>
            <label htmlFor="season-rules" className="ml-3 cursor-pointer text-sm font-bold text-text-secondary hover:text-foreground has-focus-visible:underline">
              {document ? "Trocar" : "Escolher"}
              <input
                id="season-rules"
                type="file"
                aria-label="Regulamento"
                accept={RULES_DOCUMENT_ACCEPT}
                disabled={pending}
                aria-invalid={documentError ? true : undefined}
                aria-describedby="season-rules-error"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null
                  setDocument(file)
                  setDocumentError(file && validateRulesDocument(file))
                }}
              />
            </label>
          </div>
          {documentError && (
            <p id="season-rules-error" role="alert" className="type-small font-semibold text-danger-text">
              {documentError}
            </p>
          )}
        </div>

        <fieldset className="flex flex-col gap-2.5" aria-describedby="season-modalities-error">
          <div className="flex justify-between gap-3">
            <legend className={formLabelClass}>
              Modalidades{" "}
              <span aria-hidden className="text-danger-text">
                *
              </span>
            </legend>
            <span className="type-small text-muted-foreground">Só aparecem as ativas</span>
          </div>
          <div className="rounded-lg bg-card">
            {active.map((modality, index) => {
              const checked = selectedIds.includes(modality.modality_id)
              return (
                <label
                  key={modality.modality_id}
                  className={cn(
                    "flex min-h-14 cursor-pointer items-center gap-3.5 px-4.5 has-focus-visible:ring-3 has-focus-visible:ring-ring has-focus-visible:ring-inset",
                    index > 0 && "border-t border-border",
                    !checked && "opacity-50",
                  )}
                >
                  <input type="checkbox" value={modality.modality_id} disabled={pending} className="sr-only" {...form.register("modality_ids")} />
                  <span
                    aria-hidden
                    className={cn("grid size-5.5 shrink-0 place-items-center rounded-[0.375rem]", checked ? "bg-foreground text-background" : "border-2 border-border-strong")}
                  >
                    {checked && <Check className="size-3.5" strokeWidth={3.5} />}
                  </span>
                  <span className="flex-1 type-body font-bold">{modality.name}</span>
                  <span className="type-small text-muted-foreground">{modalityRule(modality)}</span>
                </label>
              )
            })}
            <Link
              href={href("createModality")}
              className={cn("flex min-h-14 items-center gap-3.5 px-4.5 type-body font-bold hover:bg-muted", active.length > 0 && "border-t border-border")}
            >
              <Plus className="size-5" aria-hidden />
              Nova modalidade
            </Link>
          </div>
          {errors.modality_ids?.message && (
            <p id="season-modalities-error" role="alert" className="type-small font-semibold text-danger-text">
              {errors.modality_ids.message}
            </p>
          )}
        </fieldset>
      </div>

      <aside className="flex max-w-[23.75rem] min-w-0 flex-[1_1_20rem] flex-col gap-4">
        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-popover p-6">
          <span className={sectionLabelClass}>Como vai ficar</span>
          <ul className="flex flex-col gap-3.5">
            {timeline.map((step, index) => (
              <li key={step.label} className="flex gap-3">
                <span aria-hidden className={cn("mt-1.25 size-2.5 shrink-0 rounded-full", index === 0 ? "bg-warning" : "bg-border-strong")} />
                <span className="flex flex-col gap-0.5">
                  <span className="type-body font-bold">{step.label}</span>
                  <span className="type-small text-muted-foreground">{step.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-1 rounded-[0.875rem] bg-card px-4 py-3.5">
            <span className="text-[1.375rem] font-extrabold">{selected.length === 1 ? "1 modalidade" : `${selected.length} modalidades`}</span>
            <span className="type-small text-muted-foreground">{selected.length > 0 ? selected.map((modality) => modality.name).join(", ") : "Nenhuma escolhida ainda"}</span>
          </div>
          {create.isError && <InlineError>{parseCreateSeasonError(create.error)}</InlineError>}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Criando…" : openImmediately ? "Criar e abrir inscrições" : "Criar como rascunho"}
          </Button>
          <span className="type-small text-faint">{openImmediately ? "Os alunos veem as inscrições abertas na hora." : "Nada muda para os alunos até a abertura."}</span>
        </section>
      </aside>
    </form>
  )
}
