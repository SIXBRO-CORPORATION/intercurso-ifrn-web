"use client"

import { useState } from "react"
import { useActiveSeason } from "@/features/season"
import { useModalities } from "@/features/modality"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Alert, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { Chip } from "@/shared/components/ui/chip"
import { fieldClass } from "@/shared/components/ui/field-class"
import { BRACKET_FORMAT_LABELS, CONFIGURATION_LABELS } from "../constants"
import { useBracketPreview, useCreateBracket } from "../hooks/use-brackets"
import { BRACKET_FORMATS, type BracketFormat } from "../schemas/bracket-schema"
import { parseBracketError } from "../utils/bracket-create"
import { diffConfiguration, isEditableConfiguration } from "../utils/bracket-configuration"

const labelClass = "type-small font-semibold text-text-secondary"

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1 rounded-lg bg-sunken p-3">
      <dd className="text-2xl leading-none font-bold tabular-nums">{value}</dd>
      <dt className="type-small text-text-secondary">{label}</dt>
    </div>
  )
}

function CreateBracketForm({ seasonId }: { seasonId: string }) {
  const modalities = useModalities(seasonId)
  const create = useCreateBracket()
  const [modalityId, setModalityId] = useState("")
  const [format, setFormat] = useState<BracketFormat>()
  const [edits, setEdits] = useState<Record<string, string | boolean>>({})
  const preview = useBracketPreview(modalityId || undefined, format)

  if (modalities.isPending) return <ListSkeleton label="Carregando modalidades…" count={2} />
  if (modalities.isError) return <ErrorState title="Não foi possível carregar as modalidades." onRetry={() => modalities.refetch()} />
  if (modalities.data.length === 0) return <EmptyState title="Esta temporada não tem modalidades." />

  const pick = (apply: () => void) => {
    apply()
    setEdits({})
    create.reset()
  }
  const suggested = preview.data?.suggested_configuration ?? {}
  const editable = Object.entries(suggested).filter(([, value]) => isEditableConfiguration(value))
  // Números ficam como texto enquanto o monitor digita; viram número (inteiro, 1 ou mais) só ao criar.
  const resolved = Object.fromEntries(editable.map(([key, value]) => [key, edits[key] === undefined ? value : typeof value === "boolean" ? edits[key] : Number(edits[key])]))
  const invalid = editable.some(([key, value]) => typeof value === "number" && edits[key] !== undefined && !(Number.isInteger(resolved[key]) && (resolved[key] as number) >= 1))
  const configuration = preview.data ? diffConfiguration(suggested, resolved) : undefined

  return (
    <div className="max-w-2xl space-y-4">
      <Card className="space-y-4 p-4">
        <div className="space-y-1.5">
          <label htmlFor="bracket-modality" className={labelClass}>
            Modalidade
          </label>
          <select id="bracket-modality" className={fieldClass} value={modalityId} onChange={(event) => pick(() => setModalityId(event.target.value))}>
            <option value="">Selecione…</option>
            {modalities.data.map((modality) => (
              <option key={modality.modality_id} value={modality.modality_id}>
                {modality.name}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="space-y-1.5">
          <legend className={labelClass}>Formato</legend>
          <div className="flex flex-wrap gap-2">
            {BRACKET_FORMATS.map((option) => (
              <Chip key={option} selected={format === option} onClick={() => pick(() => setFormat(option))}>
                {BRACKET_FORMAT_LABELS[option]}
              </Chip>
            ))}
          </div>
        </fieldset>
      </Card>

      {(!modalityId || !format) && <p className="type-small text-text-secondary">Escolha a modalidade e o formato para ver a configuração sugerida.</p>}
      {modalityId && format && preview.isPending && <ListSkeleton label="Calculando configuração sugerida…" count={1} />}
      {preview.isError && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>{parseBracketError(preview.error)}</AlertTitle>
        </Alert>
      )}

      {preview.data && (
        <>
          <Card className="space-y-4 p-4">
            <h2 className="type-h3">Configuração sugerida</h2>
            <dl className="grid grid-cols-3 gap-3">
              <Stat label="Equipes aprovadas" value={preview.data.team_count} />
              <Stat label="Byes estimados" value={preview.data.byes_estimated} />
              <Stat label="Partidas estimadas" value={preview.data.total_matches_estimated} />
            </dl>
            {preview.data.matches_by_round.length > 0 && (
              <p className="type-small text-text-secondary">Partidas por rodada: {preview.data.matches_by_round.join(", ")}.</p>
            )}
            {editable.length > 0 && (
              <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                {editable.map(([key, value]) => {
                  const current = edits[key] ?? value
                  const id = `config-${key}`
                  const label = CONFIGURATION_LABELS[key] ?? key
                  return typeof value === "boolean" ? (
                    <label key={key} htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
                      <input id={id} type="checkbox" checked={current as boolean} disabled={create.isPending} onChange={(event) => setEdits((all) => ({ ...all, [key]: event.target.checked }))} />
                      {label}
                    </label>
                  ) : (
                    <div key={key} className="space-y-1.5">
                      <label htmlFor={id} className={labelClass}>
                        {label}
                      </label>
                      <input
                        id={id}
                        type="number"
                        min={1}
                        className={fieldClass}
                        value={String(current)}
                        disabled={create.isPending}
                        aria-invalid={edits[key] !== undefined && !(Number.isInteger(resolved[key]) && (resolved[key] as number) >= 1) ? true : undefined}
                        onChange={(event) => setEdits((all) => ({ ...all, [key]: event.target.value }))}
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
          {invalid && (
            <p role="alert" className="type-small text-danger-text">
              Informe números inteiros de 1 em diante.
            </p>
          )}
          {create.isError && (
            <Alert variant="destructive" role="alert">
              <AlertTitle>{parseBracketError(create.error)}</AlertTitle>
            </Alert>
          )}
          <div className="flex justify-end">
            <Button type="button" disabled={create.isPending || invalid} onClick={() => create.mutate({ modalityId, format: format!, configuration })}>
              {create.isPending ? "Criando…" : "Criar chaveamento"}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

export function CreateBracketView() {
  const season = useActiveSeason()
  if (season.isPending) return <ListSkeleton label="Carregando temporada…" count={2} />
  if (season.isError) return <ErrorState title="Não foi possível carregar a temporada." onRetry={() => season.refetch()} />
  if (!season.data) return <EmptyState title="Não há temporada ativa." description="Crie ou abra uma temporada para montar os chaveamentos." />
  return <CreateBracketForm seasonId={season.data.season_id} />
}
