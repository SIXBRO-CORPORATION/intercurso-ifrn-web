"use client"

import { useState } from "react"
import { Check, Share } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { Button } from "@/shared/components/ui/button"
import type { Match } from "../types/match"
import { teamsLabel } from "../utils/match-card"

/** Abre o compartilhamento do aparelho; onde não existe, copia o link. */
export function ShareButton({ match }: { match: Match }) {
  const [copied, setCopied] = useState(false)

  async function share() {
    const url = window.location.origin + href("match", { id: match.match_id })
    try {
      if (navigator.share) return await navigator.share({ title: teamsLabel(match), url })
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // Fechar a janela de compartilhamento também cai aqui; não há o que avisar.
    }
  }

  return (
    <>
      <Button type="button" variant="secondary" size="icon" aria-label="Compartilhar partida" onClick={() => void share()}>
        {copied ? <Check className="size-5" aria-hidden /> : <Share className="size-5" aria-hidden />}
      </Button>
      <span role="status" className="sr-only">{copied ? "Link copiado" : ""}</span>
    </>
  )
}
