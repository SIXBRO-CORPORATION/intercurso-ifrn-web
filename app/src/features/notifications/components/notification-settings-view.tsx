"use client"

import { useState, useSyncExternalStore } from "react"
import { useMutation } from "@tanstack/react-query"
import { href } from "@/core/routes/route-registry"
import { BackLink, Page } from "@/shared/components/page"
import { ErrorState, InlineError, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { PUSH_MESSAGES } from "../constants"
import { useFollows, usePreferences, useRemoveFollow, useSavePreferences } from "../hooks/use-notifications"
import { sendTestPush } from "../repositories/notification-repository"
import { disablePush, enablePush, pushState, type PushState } from "../utils/web-push"
import { Toggle } from "./toggle"

const noSubscribe = () => () => {}

function BrowserCard() {
  // A permissão só existe no navegador; no servidor vale "desligado".
  const initial = useSyncExternalStore(noSubscribe, pushState, () => "default" as const)
  const [changed, setChanged] = useState<PushState>()
  const state = changed ?? initial
  const toggle = useMutation({
    mutationFn: async () => {
      if (state !== "granted") return enablePush()
      await disablePush()
      return pushState()
    },
    onSuccess: setChanged,
  })
  const test = useMutation({ mutationFn: sendTestPush })

  return (
    <Card className="space-y-3 p-5">
      <p className="font-semibold">{PUSH_MESSAGES[state]}</p>
      <div className="flex flex-wrap gap-2">
        {(state === "default" || state === "granted") && (
          <Button variant={state === "granted" ? "secondary" : "default"} disabled={toggle.isPending} onClick={() => toggle.mutate()}>
            {state === "granted" ? "Desligar neste navegador" : "Ligar avisos"}
          </Button>
        )}
        {state === "granted" && (
          <Button variant="ghost" disabled={test.isPending} onClick={() => test.mutate()}>
            Mandar um teste
          </Button>
        )}
      </div>
      {test.isSuccess && <p role="status">Teste enviado.</p>}
      {(toggle.isError || test.isError) && <InlineError>Não foi possível concluir. Tente de novo.</InlineError>}
    </Card>
  )
}

export function NotificationSettingsView() {
  const follows = useFollows()
  const preferences = usePreferences()
  const save = useSavePreferences()
  const remove = useRemoveFollow()
  const frame = (children: React.ReactNode) => (
    <Page title="Avisos">
      <div className="flex max-w-180 flex-col gap-6">
        <div>
          <BackLink href={href("profile")} label="Você" />
        </div>
        {children}
      </div>
    </Page>
  )

  if (follows.isPending || preferences.isPending) return frame(<ListSkeleton label="Carregando avisos…" />)
  if (follows.isError || preferences.isError) {
    return frame(<ErrorState title="Não foi possível carregar seus avisos." onRetry={() => void Promise.all([follows.refetch(), preferences.refetch()])} />)
  }

  return frame(
    <>
      <BrowserCard />
      <section className="space-y-2">
        <h2 className="type-h2">Você segue</h2>
        {remove.isError && <InlineError>Não foi possível deixar de seguir. Tente de novo.</InlineError>}
        {follows.data.length === 0 && <p className="text-muted-foreground">Nenhum jogo ou equipe por enquanto.</p>}
        <ul className="space-y-2">
          {follows.data.map((follow) => (
            <li key={follow.target_id} className="flex items-center justify-between gap-3 rounded-lg bg-card px-4 py-3">
              <span className="font-semibold">{follow.name}</span>
              <Button variant="ghost" size="sm" aria-label={`Deixar de seguir ${follow.name}`} onClick={() => remove.mutate(follow)}>
                Deixar de seguir
              </Button>
            </li>
          ))}
        </ul>
      </section>
      <Card className="space-y-2 p-5">
        <Toggle
          label="Silenciar durante as aulas"
          hint="Seg a sex, 7h às 12h. Os jogos das suas equipes sempre avisam."
          checked={preferences.data.quiet_during_class}
          disabled={save.isPending}
          onChange={(quiet_during_class) => save.mutate({ ...preferences.data, quiet_during_class })}
        />
        <Toggle
          label="Minha equipe"
          hint="Entradas, doações e aprovação"
          checked={preferences.data.team_updates}
          disabled={save.isPending}
          onChange={(team_updates) => save.mutate({ ...preferences.data, team_updates })}
        />
        {save.isError && <InlineError>Não foi possível salvar. Tente de novo.</InlineError>}
      </Card>
    </>,
  )
}
