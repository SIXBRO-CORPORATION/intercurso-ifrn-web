"use client"

import { useState } from "react"
import { Flag, LoaderCircle } from "lucide-react"
import { useBrackets } from "@/features/bracket"
import { FormField, formFieldClass } from "@/shared/components/form-field"
import { Page } from "@/shared/components/page"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { useFinishSeason } from "../hooks/use-finish-season"
import { usePendingMatches } from "../hooks/use-pending-matches"
import type { SeasonDetail } from "../schemas/season-schema"
import { getFinishBlock, parseFinishSeasonError } from "../utils/finish-season"
import { CheckItem } from "./check-item"
import { SeasonPhases } from "./season-phases"

function pendingLabel(count: number) {
  if (count === 0) return "Nenhuma partida pendente"
  return count === 1 ? "1 partida pendente" : `${count} partidas pendentes`
}

/** Encerrar a temporada (modo da própria tela da temporada): checklist à esquerda, confirmação pelo nome à direita. */
export function FinishSeasonView({ season, onBack }: { season: SeasonDetail; onBack: () => void }) {
  const finish = useFinishSeason(season.season_id)
  const brackets = useBrackets(season.season_id)
  const pending = usePendingMatches(season.season_id, season.status === "IN_PROGRESS")
  const [typed, setTyped] = useState("")
  const checking = season.status === "IN_PROGRESS" && pending.isPending
  const block = pending.isError ? "Não foi possível verificar as partidas pendentes." : getFinishBlock(season.status, pending.data ?? 0)
  const ready = !checking && !block
  const finishedBrackets = brackets.data?.filter((bracket) => bracket.status === "FINISHED").length ?? 0

  return (
    <Page
      title={`Encerrar o ${season.name}?`}
      subtitle="Resultados viram definitivos e o ano fecha para todo o campus."
      back={{ label: "Temporada", onClick: onBack }}
      backAbove
    >
      <SeasonPhases season={season} />
      <div className="flex flex-wrap items-start gap-8">
        <section className="flex min-w-0 flex-[2_1_32.5rem] flex-col gap-4 rounded-2xl bg-card p-7">
          <h2 className="type-h2">Antes de encerrar</h2>
          {checking ? (
            <p role="status" className="flex items-center gap-2 type-body text-muted-foreground">
              <LoaderCircle className="size-4.5 animate-spin" aria-hidden />
              Verificando partidas…
            </p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              <CheckItem ok={season.status === "IN_PROGRESS"}>Temporada em andamento</CheckItem>
              {!pending.isError && season.status === "IN_PROGRESS" && <CheckItem ok={pending.data === 0}>{pendingLabel(pending.data ?? 0)}</CheckItem>}
              {brackets.data && brackets.data.length > 0 && (
                <CheckItem ok={finishedBrackets === brackets.data.length}>
                  {finishedBrackets} de {brackets.data.length} {brackets.data.length === 1 ? "chave encerrada" : "chaves encerradas"}
                </CheckItem>
              )}
            </ul>
          )}
          {block && !checking && <p className="type-small text-faint">{block}</p>}
        </section>
        <aside className="flex max-w-[23.75rem] min-w-0 flex-[1_1_18.75rem] flex-col gap-5 rounded-2xl border border-border bg-popover p-7">
          <h2 className="type-h2">Encerrar</h2>
          <form
            noValidate
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              if (ready && typed === season.name) finish.mutate(typed, { onSuccess: onBack })
            }}
          >
            {ready && (
              <FormField id="finish-confirmation" label="Para confirmar, digite o nome da temporada" required>
                <input
                  id="finish-confirmation"
                  className={formFieldClass}
                  autoComplete="off"
                  placeholder={season.name}
                  value={typed}
                  disabled={finish.isPending}
                  onChange={(event) => setTyped(event.target.value)}
                />
              </FormField>
            )}
            {finish.isError && <InlineError>{parseFinishSeasonError(finish.error)}</InlineError>}
            <Button type="submit" size="lg" className="w-full" disabled={!ready || typed !== season.name || finish.isPending}>
              <Flag aria-hidden />
              {finish.isPending ? "Encerrando…" : "Encerrar a temporada"}
            </Button>
            <p className="type-small text-faint">{ready ? "Não tem volta: resultados viram definitivos." : "Libera quando os itens acima estiverem resolvidos."}</p>
          </form>
        </aside>
      </div>
    </Page>
  )
}
