"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Sparkles } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { useModalities, type Modality } from "@/features/modality"
import { useActiveSeason } from "@/features/season"
import { cn } from "@/lib/utils"
import { sectionLabelClass } from "@/shared/components/form-field"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, InlineError, ListSkeleton } from "@/shared/components/request-states"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { BRACKET_FORMAT_DESCRIPTIONS, BRACKET_FORMAT_LABELS, BRACKET_STATUS_BADGES, CONFIGURATION_LABELS } from "../constants"
import { useBracketPreview, useBrackets, useCreateBracket } from "../hooks/use-brackets"
import { BRACKET_FORMATS, type BracketFormat, type BracketSummary } from "../schemas/bracket-schema"
import { parseBracketError } from "../utils/bracket-create"
import { diffConfiguration, isEditableConfiguration } from "../utils/bracket-configuration"
import { bracketHref } from "../utils/bracket-href"
import { bracketSteps, roundLabel } from "../utils/bracket-steps"

const BACK_TO_TABLE = { href: href("bracket"), label: "Tabela" }
const numberClass =
  "h-9 w-14 rounded-[0.625rem] bg-background px-2.5 text-center text-base font-extrabold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:ring-2 aria-invalid:ring-danger-text disabled:text-faint"

/** Progresso da chave: Formato, Rascunho, Publicada. */
function Steps({ bracket }: { bracket?: BracketSummary }) {
  const steps = bracketSteps(bracket?.status)
  return (
    <ol aria-label="Etapas da chave" className="flex gap-1.5">
      {steps.map((step, index) => {
        const last = index === steps.length - 1
        return (
          <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className={cn("flex flex-col gap-1.5", last ? "flex-[0_1_auto]" : "flex-[1_1_auto]")}>
            <span className="flex items-center gap-1.5">
              {step.state === "done" ? (
                <span className="grid size-4.5 shrink-0 place-items-center rounded-full bg-foreground text-background">
                  <Check className="size-3" strokeWidth={3.5} aria-hidden />
                </span>
              ) : (
                <span className={cn("size-4.5 shrink-0 rounded-full", step.state === "current" ? "border-3 border-warning" : "border-2 border-border-strong")} />
              )}
              {!last && <span className={cn("h-0.5 flex-1", step.state === "done" ? "bg-foreground" : "bg-border-strong")} />}
            </span>
            <span className={cn("text-xs font-bold", step.state === "next" && "text-faint")}>{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

function ModalityCard({ modality, bracket, highlight, onBuild }: { modality: Modality; bracket?: BracketSummary; highlight: boolean; onBuild: () => void }) {
  const badge = bracket ? BRACKET_STATUS_BADGES[bracket.status] : { label: "Sem chave", variant: "neutral" as const }
  const detail = bracket
    ? `${BRACKET_FORMAT_LABELS[bracket.format]}, ${bracket.finished_matches} de ${bracket.total_matches} jogos encerrados`
    : `${modality.min_members} a ${modality.max_members} atletas por equipe`
  return (
    <section
      aria-label={modality.name}
      className={cn("flex min-w-0 flex-[1_1_27.5rem] flex-col gap-4.5 rounded-2xl bg-card p-6", highlight && "ring-[1.5px] ring-foreground ring-inset")}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-col gap-1">
          <span className="type-h2">{modality.name}</span>
          <span className="text-sm text-muted-foreground">{detail}</span>
        </span>
        <Badge variant={badge.variant}>{badge.label}</Badge>
      </div>
      <Steps bracket={bracket} />
      {bracket ? (
        <Button asChild variant="secondary" className="h-12 px-6.5 text-base">
          <Link href={bracketHref(bracket.bracket_id)}>Ver chave</Link>
        </Button>
      ) : (
        <Button type="button" size="lg" className="px-6.5" onClick={onBuild}>
          Montar chave
        </Button>
      )}
    </section>
  )
}

function FormatStep({ modality, onBack }: { modality: Modality; onBack: () => void }) {
  const create = useCreateBracket()
  const [format, setFormat] = useState<BracketFormat>()
  const [edits, setEdits] = useState<Record<string, string | boolean>>({})
  const preview = useBracketPreview(modality.modality_id, format)

  const pick = (option: BracketFormat) => {
    setFormat(option)
    setEdits({})
    create.reset()
  }
  const suggested = preview.data?.suggested_configuration ?? {}
  const editable = Object.entries(suggested).filter(([, value]) => isEditableConfiguration(value))
  // Números ficam como texto enquanto o monitor digita; viram número (inteiro, 1 ou mais) só ao criar.
  const resolved = Object.fromEntries(editable.map(([key, value]) => [key, edits[key] === undefined ? value : typeof value === "boolean" ? edits[key] : Number(edits[key])]))
  const badNumber = (key: string) => edits[key] !== undefined && !(Number.isInteger(resolved[key]) && (resolved[key] as number) >= 1)
  const invalid = editable.some(([key, value]) => typeof value === "number" && badNumber(key))
  const configuration = preview.data ? diffConfiguration(suggested, resolved) : undefined
  const rounds = preview.data?.matches_by_round ?? []
  const tallest = Math.max(1, ...rounds)

  return (
    <Page
      title={`${modality.name}: como vai ser?`}
      subtitle={preview.data ? `${preview.data.team_count} equipes aprovadas.` : "Escolha o formato para ver quantos jogos a chave terá."}
      back={{ label: "Chaves", onClick: onBack }}
      backAbove
    >
      <div className="flex flex-wrap items-start gap-6">
        <fieldset className="flex min-w-0 flex-[1_1_22rem] flex-col gap-3">
          <legend className="sr-only">Formato</legend>
          {BRACKET_FORMATS.map((option) => {
            const selected = format === option
            return (
              <label
                key={option}
                className={cn(
                  "flex cursor-pointer items-center gap-4 rounded-[1.125rem] bg-card px-5 py-4.5 has-focus-visible:ring-3 has-focus-visible:ring-ring",
                  selected && "ring-[1.5px] ring-foreground ring-inset",
                )}
              >
                <input type="radio" name="bracket-format" value={option} checked={selected} disabled={create.isPending} className="sr-only" onChange={() => pick(option)} />
                <span className="flex flex-1 flex-col gap-1">
                  <span className="text-[1.0625rem] font-extrabold">{BRACKET_FORMAT_LABELS[option]}</span>
                  <span className="type-small text-muted-foreground">
                    {selected && preview.data ? `${preview.data.total_matches_estimated} jogos, ${preview.data.team_count} equipes` : BRACKET_FORMAT_DESCRIPTIONS[option]}
                  </span>
                </span>
                <span
                  aria-hidden
                  className={cn("size-6 shrink-0 rounded-full", selected ? "border-[7px] border-foreground bg-background" : "border-2 border-border-strong")}
                />
              </label>
            )
          })}
          <p className="mt-1 type-small text-faint">Os números vêm da sugestão do sistema para as equipes aprovadas. Nada é criado até você gerar.</p>
        </fieldset>

        <aside className="flex min-w-0 flex-[0_1_26.25rem] flex-col gap-5 rounded-3xl border border-border bg-popover p-7">
          <span className={sectionLabelClass}>Como fica</span>
          {!format && <p className="type-body text-muted-foreground">Escolha um formato para ver como fica.</p>}
          {format && preview.isPending && <ListSkeleton label="Calculando configuração sugerida…" count={1} />}
          {preview.isError && <InlineError>{parseBracketError(preview.error)}</InlineError>}
          {preview.data && (
            <>
              <dl className="flex gap-3">
                {[
                  { label: "Jogos", value: preview.data.total_matches_estimated },
                  { label: "Equipes aprovadas", value: preview.data.team_count },
                  { label: "Folgas na 1ª rodada", value: preview.data.byes_estimated },
                ].map(({ label, value }) => (
                  <div key={label} className="flex flex-1 flex-col-reverse gap-0.5">
                    <dt className="type-small text-muted-foreground">{label}</dt>
                    <dd className="text-4xl leading-10 font-extrabold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              {rounds.length > 0 && (
                <ul aria-label="Jogos por rodada" className="flex h-30 items-end gap-2.5">
                  {rounds.map((count, index) => (
                    <li key={index} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-xs font-bold text-text-secondary">{count}</span>
                      <span className={cn("w-full rounded-sm", index === 0 ? "bg-text-secondary" : "bg-foreground")} style={{ height: `${Math.max(6, (count / tallest) * 80)}px` }} />
                      <span className="text-[0.6875rem] whitespace-nowrap text-faint">{roundLabel(index)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {editable.length > 0 && (
                <div className="rounded-lg bg-card">
                  {editable.map(([key, value]) => {
                    const current = edits[key] ?? value
                    const id = `config-${key}`
                    const label = CONFIGURATION_LABELS[key] ?? key
                    return (
                      <label key={key} htmlFor={id} className="flex min-h-14 items-center justify-between gap-4 border-border px-4 py-2 not-first:border-t">
                        <span className="type-body font-bold">{label}</span>
                        {typeof value === "boolean" ? (
                          <>
                            <input
                              id={id}
                              type="checkbox"
                              role="switch"
                              className="peer sr-only"
                              checked={current as boolean}
                              disabled={create.isPending}
                              onChange={(event) => setEdits((all) => ({ ...all, [key]: event.target.checked }))}
                            />
                            <span
                              aria-hidden
                              className="relative h-7 w-12 shrink-0 cursor-pointer rounded-full bg-border-strong transition peer-checked:bg-live peer-focus-visible:ring-3 peer-focus-visible:ring-ring after:absolute after:top-0.75 after:left-0.75 after:size-5.5 after:rounded-full after:bg-muted-foreground after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-foreground"
                            />
                          </>
                        ) : (
                          <input
                            id={id}
                            type="number"
                            min={1}
                            className={numberClass}
                            value={String(current)}
                            disabled={create.isPending}
                            aria-invalid={badNumber(key) ? true : undefined}
                            onChange={(event) => setEdits((all) => ({ ...all, [key]: event.target.value }))}
                          />
                        )}
                      </label>
                    )
                  })}
                </div>
              )}
              {invalid && (
                <p role="alert" className="type-small font-semibold text-danger-text">
                  Informe números inteiros de 1 em diante.
                </p>
              )}
              {create.isError && <InlineError>{parseBracketError(create.error)}</InlineError>}
              <Button
                type="button"
                size="lg"
                className="h-14 w-full"
                disabled={create.isPending || invalid}
                onClick={() => create.mutate({ modalityId: modality.modality_id, format: format!, configuration })}
              >
                <Sparkles aria-hidden />
                {create.isPending ? "Gerando…" : "Gerar chave"}
              </Button>
            </>
          )}
        </aside>
      </div>
    </Page>
  )
}

function SeasonBrackets({ seasonId, seasonName }: { seasonId: string; seasonName: string }) {
  const modalities = useModalities(seasonId)
  const brackets = useBrackets(seasonId)
  const [chosen, setChosen] = useState<Modality | null>(null)

  if (chosen) return <FormatStep modality={chosen} onBack={() => setChosen(null)} />

  const body =
    modalities.isPending || brackets.isPending ? (
      <ListSkeleton label="Carregando modalidades…" count={2} />
    ) : modalities.isError ? (
      <ErrorState title="Não foi possível carregar as modalidades." onRetry={() => modalities.refetch()} />
    ) : brackets.isError ? (
      <ErrorState title="Não foi possível carregar as chaves." onRetry={() => brackets.refetch()} />
    ) : modalities.data.length === 0 ? (
      <EmptyState title="Esta temporada não tem modalidades." />
    ) : (
      (() => {
        const byModality = new Map((brackets.data ?? []).map((bracket) => [bracket.modality_id, bracket]))
        const firstWithout = modalities.data.find((modality) => !byModality.has(modality.modality_id))
        return (
          <div className="flex flex-wrap gap-5">
            {modalities.data.map((modality) => (
              <ModalityCard
                key={modality.modality_id}
                modality={modality}
                bracket={byModality.get(modality.modality_id)}
                highlight={modality === firstWithout}
                onBuild={() => setChosen(modality)}
              />
            ))}
          </div>
        )
      })()
    )

  return (
    <Page title="Chaves" subtitle={`Monte a chave de cada modalidade da ${seasonName}.`} back={BACK_TO_TABLE} backAbove>
      {body}
    </Page>
  )
}

export function CreateBracketView() {
  const season = useActiveSeason()
  const frame = (children: React.ReactNode) => (
    <Page title="Chaves" back={BACK_TO_TABLE} backAbove>
      {children}
    </Page>
  )
  if (season.isPending) return frame(<ListSkeleton label="Carregando temporada…" count={2} />)
  if (season.isError) return frame(<ErrorState title="Não foi possível carregar a temporada." onRetry={() => season.refetch()} />)
  if (!season.data) return frame(<EmptyState title="Não há temporada ativa." description="Crie ou abra uma temporada para montar as chaves." />)
  return <SeasonBrackets seasonId={season.data.season_id} seasonName={season.data.name} />
}
