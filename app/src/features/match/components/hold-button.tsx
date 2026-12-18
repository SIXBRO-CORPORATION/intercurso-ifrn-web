"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = {
  onComplete: () => void
  children: ReactNode
  /** Tecla que também segura a ação (a mesa usa Espaço ou Enter). */
  hotkey?: "Space" | "Enter"
  duration?: number
  disabled?: boolean
  className?: string
}

/** Só o que não tem volta pede segurar: o preenchimento mostra quanto falta. Soltar antes cancela. */
export function HoldButton({ onComplete, children, hotkey, duration = 1200, disabled, className }: Props) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const done = useRef(onComplete)
  useEffect(() => {
    done.current = onComplete
  })

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setHolding(false)
  }, [])

  const start = useCallback(() => {
    if (disabled || timer.current) return
    setHolding(true)
    timer.current = setTimeout(() => {
      timer.current = null
      setHolding(false)
      done.current()
    }, duration)
  }, [disabled, duration])

  useEffect(() => {
    if (!hotkey) return
    const down = (event: KeyboardEvent) => {
      if (event.code !== hotkey || event.repeat) return
      event.preventDefault()
      start()
    }
    const up = (event: KeyboardEvent) => event.code === hotkey && cancel()
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      cancel()
    }
  }, [hotkey, start, cancel])

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={typeof children === "string" ? `${children} (segure)` : undefined}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(event) => event.preventDefault()}
      className={cn(
        "relative inline-flex h-16 w-full touch-none items-center justify-center overflow-hidden rounded-2xl bg-primary px-6 text-lg font-extrabold text-primary-foreground outline-none select-none focus-visible:ring-3 focus-visible:ring-ring disabled:pointer-events-none disabled:bg-muted disabled:text-faint",
        className,
      )}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-live ease-linear"
        style={{ width: holding ? "100%" : "0%", transitionProperty: "width", transitionDuration: holding ? `${duration}ms` : "150ms" }}
      />
      <span className="relative z-10 text-live-foreground mix-blend-normal">{children}</span>
    </button>
  )
}
