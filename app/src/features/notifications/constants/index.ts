import type { PushState } from "../utils/web-push"

export const FOLLOW_CHOICES = [
  { key: "notify_start", label: "Início do jogo", hint: "Quando a bola rolar" },
  { key: "notify_score", label: "Gols e pontos", hint: "Cartão vermelho vem junto; no vôlei, fim de set" },
  { key: "notify_result", label: "Fim e resultado", hint: "Com o placar final" },
] as const

export const PUSH_MESSAGES: Record<PushState, string> = {
  granted: "Avisos ligados neste navegador.",
  default: "Avisos desligados neste navegador.",
  blocked: "Os avisos estão bloqueados neste navegador. Libere nas permissões do site, ao lado do endereço.",
  unsupported: "Este navegador não recebe avisos.",
  unconfigured: "Os avisos no navegador ainda não estão disponíveis.",
}
