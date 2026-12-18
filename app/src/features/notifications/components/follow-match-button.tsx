"use client"

import { useEffect, useRef, useState } from "react"
import { isAxiosError } from "axios"
import { Bell, BellRing } from "lucide-react"
import { LoginRequiredDialog } from "@/features/auth/components/login-required-dialog"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { savePendingFollow, takePendingFollow } from "@/infrastructure/storage/pending-action-storage"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { FOLLOW_CHOICES, PUSH_MESSAGES } from "../constants"
import { useFollows, useRemoveFollow, useSaveFollow } from "../hooks/use-notifications"
import type { FollowChoice } from "../repositories/notification-repository"
import { enablePush, pushState, type PushState } from "../utils/web-push"
import { Toggle } from "./toggle"

type Props = { matchId: string; label: string; live?: boolean; teams?: { id: string; name: string }[] }
type Step = "login" | "expired" | "permission" | "panel" | null

const ALL = { notify_start: true, notify_score: true, notify_result: true }

export function FollowMatchButton({ matchId, label, live, teams = [] }: Props) {
  const { status } = useAuth()
  const signedIn = status === "authenticated"
  const follows = useFollows(signedIn)
  const save = useSaveFollow()
  const remove = useRemoveFollow()
  const [step, setStep] = useState<Step>(null)
  const [push, setPush] = useState<PushState>("default")
  const wasSignedIn = useRef(false)

  // A consulta desativada guarda o cache da sessão anterior.
  const followOf = (type: "MATCH" | "TEAM", id: string) =>
    signedIn ? follows.data?.find((f) => f.target_type === type && f.target_id === id) : undefined
  const current = followOf("MATCH", matchId)

  const store = (choice: FollowChoice) =>
    save.mutate(choice, {
      onError: (error) => {
        if (!isAxiosError(error) || error.response?.status !== 401) return
        savePendingFollow(matchId)
        setStep("expired")
      },
    })

  const follow = (state: PushState) => {
    setPush(state)
    setStep("panel")
    store({ target_type: "MATCH", target_id: matchId, ...ALL })
  }

  const openPanel = () => {
    setPush(pushState())
    setStep("panel")
  }

  const start = () => {
    // Jogo já seguido mantém as escolhas de quem segue.
    if (current) return openPanel()
    const state = pushState()
    if (state === "default") setStep("permission")
    else follow(state)
  }

  const click = () => {
    if (!signedIn) {
      savePendingFollow(matchId)
      setStep(wasSignedIn.current ? "expired" : "login")
    } else start()
  }

  const allow = async () => {
    // Falha ao registrar o navegador não impede de seguir o jogo.
    follow(await enablePush().catch(() => pushState()))
  }

  const loading = status === "loading" || (signedIn && follows.isPending)
  const ready = signedIn && !follows.isPending

  useEffect(() => {
    if (!ready) return
    wasSignedIn.current = true
    // Fora do corpo do efeito: start() muda estado.
    if (takePendingFollow(matchId)) queueMicrotask(start)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- retoma só quando a sessão e os seguidos chegam
  }, [ready, matchId])

  const cancelLogin = () => {
    takePendingFollow(matchId)
    setStep(null)
  }

  return (
    <>
      <Button type="button" variant={current ? "secondary" : "default"} disabled={loading} onClick={click}>
        {current ? <BellRing aria-hidden /> : <Bell aria-hidden />}
        {current ? "Aviso ativo" : live ? "Me avise" : "Me avise quando começar"}
      </Button>

      {(step === "login" || step === "expired") && (
        <LoginRequiredDialog
          title={step === "expired" ? "Entre de novo" : "Entre para ser avisado"}
          description={step === "expired" ? "Sua sessão expirou. Entre para terminar de ativar o aviso." : `Avisamos quando ${label} começar. É só usar sua conta do SUAP.`}
          onClose={cancelLogin}
        />
      )}

      {step === "permission" && (
        <Dialog open onOpenChange={(open) => !open && follow("default")}>
          <DialogContent>
            <DialogTitle>Receber avisos neste navegador?</DialogTitle>
            <DialogDescription>O navegador vai pedir sua permissão. Usamos só para os jogos e equipes que você seguir.</DialogDescription>
            <DialogFooter>
              <Button variant="secondary" onClick={() => follow("default")}>
                Agora não
              </Button>
              <Button onClick={() => void allow()}>Permitir avisos</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {step === "panel" && (
        <Dialog open onOpenChange={(open) => !open && setStep(null)}>
          <DialogContent>
            <DialogTitle>{current ? "Você segue este jogo" : "Avisos deste jogo"}</DialogTitle>
            <DialogDescription>{PUSH_MESSAGES[push]}</DialogDescription>
            {(save.isError || remove.isError) && <InlineError>Não foi possível salvar o aviso. Tente de novo.</InlineError>}
            {current &&
              FOLLOW_CHOICES.map((choice) => (
                <Toggle key={choice.key} label={choice.label} hint={choice.hint} checked={current[choice.key]} disabled={save.isPending} onChange={(checked) => store({ ...current, [choice.key]: checked })} />
              ))}
            {teams.map((team) => (
              <Toggle
                key={team.id}
                label={`Seguir ${team.name}`}
                hint="Todo jogo novo da equipe entra seguido"
                checked={!!followOf("TEAM", team.id)}
                onChange={(checked) => {
                  const target = { target_type: "TEAM" as const, target_id: team.id }
                  if (checked) store({ ...target, ...ALL })
                  else remove.mutate(target)
                }}
              />
            ))}
            {current && (
              <Button variant="ghost" onClick={() => remove.mutate(current, { onSuccess: () => setStep(null) })}>
                Deixar de seguir
              </Button>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
