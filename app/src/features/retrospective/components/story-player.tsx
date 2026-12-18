"use client"

import { useCallback, useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { ShareArtButton } from "@/features/share"
import { cn } from "@/lib/utils"
import { Button } from "@/shared/components/ui/button"
import type { Chapter } from "../utils/chapters"

const DURATION = 8000

export function StoryPlayer({ chapters, onClose }: { chapters: Chapter[]; onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const chapter = chapters[Math.min(index, chapters.length - 1)]
  const move = useCallback((step: number) => setIndex((current) => Math.min(chapters.length - 1, Math.max(0, current + step))), [chapters.length])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Diálogo aberto por cima cuida das próprias teclas.
      if (event.defaultPrevented || document.querySelector("[role=dialog]")) return
      if (event.key === "ArrowRight") move(1)
      else if (event.key === "ArrowLeft") move(-1)
      else if (event.key === "Escape") onClose()
      else if (event.key === " " && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault()
        setPaused((value) => !value)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [move, onClose])

  useEffect(() => {
    // Quem pede menos movimento avança no próprio ritmo.
    if (paused || index >= chapters.length - 1 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    // Com a arte aberta o capítulo não pode mudar por baixo.
    const timer = setInterval(() => !document.querySelector("[role=dialog]") && move(1), DURATION)
    return () => clearInterval(timer)
  }, [index, paused, move, chapters.length])

  return (
    <section aria-label="Retrospectiva" className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <ol aria-label="Capítulos" className="flex gap-1">
        {chapters.map((item, position) => (
          <li key={item.id} className="flex-1">
            <button type="button" aria-label={item.eyebrow} aria-current={position === index ? "step" : undefined} onClick={() => setIndex(position)} className={cn("block h-1.5 w-full rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring", position <= index ? "bg-live" : "bg-muted")} />
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-2xl bg-card px-6 py-10 text-center">
        <p className="type-overline text-live">{chapter.eyebrow}</p>
        <h2 className="type-h1">{chapter.title}</h2>
        {chapter.big && <p className="type-score">{chapter.big}</p>}
        <p className="text-muted-foreground">{chapter.text}</p>
        {chapter.lines && (
          <ul className="space-y-1 font-semibold">
            {chapter.lines.map((line, position) => (
              <li key={`${position}-${line}`}>{line}</li>
            ))}
          </ul>
        )}
        {chapter.art && <ShareArtButton key={chapter.id} label="Compartilhar capítulo" art={chapter.art} link={href("retrospective")} filename={`retrospectiva-${chapter.id}`} />}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="secondary" size="icon" aria-label="Capítulo anterior" disabled={index === 0} onClick={() => move(-1)}>
          <ChevronLeft aria-hidden />
        </Button>
        <Button variant="secondary" onClick={() => setPaused((value) => !value)}>
          {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
          {paused ? "Continuar" : "Pausar"}
        </Button>
        <Button variant="secondary" size="icon" aria-label="Próximo capítulo" disabled={index >= chapters.length - 1} onClick={() => move(1)}>
          <ChevronRight aria-hidden />
        </Button>
        <Button variant="ghost" onClick={onClose}>
          <X aria-hidden /> Fechar
        </Button>
      </div>
    </section>
  )
}
