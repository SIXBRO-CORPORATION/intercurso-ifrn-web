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

type Props = { matchId: string; label: string; teams?: { id: string; name: string }[] }
type Step = "login" | "expired" | "permission" | "panel" | null

const ALL = { notify_start: true, notify_score: true, notify_result: true }

export function FollowMatchButton({ matchId, label, teams = [] }: Props) {
  const { status } = useAuth()
  const signedIn = status === "authenticated"
  const follows = useFollows(signedIn)
  const save = useSaveFollow()
  const remove = useRemoveFollow()
  const [step, setStep] = useState<Step>(null)
  const [push, setPush] = useState<PushState>("default")
  const wasSignedIn = useRef(false)

  const followOf = (type: "MATCH" | "TEAM", id: string) => follows.data?.find((f) => f.target_type === type && f.target_id === id)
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

  const start = () => {
    const state = pushState()
    if (state === "default") setStep("permission")
    else follow(state)
  }

  const click = () => {
    if (!signedIn) {
      savePendingFollow(matchId)
      setStep(wasSignedIn.current ? "expired" : "login")
    } else if (current) {
      setPush(pushState())
      setStep("panel")
    } else start()
  }

  const allow = async () => {
    // Falha ao registrar o navegador não impede de seguir o jogo.
    follow(await enablePush().catch(() => pushState()))
  }

  useEffect(() => {
    if (!signedIn) return
    wasSignedIn.current = true
    // Fora do corpo do efeito: start() muda estado.
    if (takePendingFollow(matchId)) queueMicrotask(start)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- retoma só quando a sessão aparece
  }, [signedIn, matchId])

  const cancelLogin = () => {
    takePendingFollow(matchId)
    setStep(null)
  }

  return (
    <>
      <Button type="button" variant={current ? "secondary" : "default"} disabled={status === "loading"} onClick={click}>
        {current ? <BellRing aria-hidden /> : <Bell aria-hidden />}
        {current ? "Aviso ativo" : "Me avise quando começar"}
      </Button>

      {(step === "login" || step === "expired") && (
        <LoginRequiredDialog
          title={step === "expired" ? "Entre de novo" : "Entre para ser avisado"}
          description={step === "expired" ? "Sua sessão expirou. Entre para terminar de ativar o aviso." : `Avisamos quando ${label} começar. É só usar sua conta do SUAP.`}
          onClose={cancelLogin}
        />
      )}

      {step === "permission" && (
        <Dialog open onOpenChange={(open) => !open && setStep(null)}>
          <DialogContent>
            <DialogTitle>Receber avisos neste navegador?</DialogTitle>
            <DialogDescription>O navegador vai pedir sua permissão. Usamos só para os jogos e equipes que você seguir.</DialogDescription>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setStep(null)}>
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
            <DialogTitle>Você segue este jogo</DialogTitle>
            <DialogDescription>{PUSH_MESSAGES[push]}</DialogDescription>
            {save.isError && <InlineError>Não foi possível salvar o aviso. Tente de novo.</InlineError>}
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
