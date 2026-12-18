"use client"

import { useEffect } from "react"
import { Keyboard, ScreenShare } from "lucide-react"
import type { RealtimeStatus } from "@/core/realtime/types"
import { ConnectionBadge, ConsoleCard, Kbd, SectionLabel } from "./console-parts"

/** Mantém a tela acesa enquanto a mesa está aberta (quando o navegador permite). */
function useKeepAwake(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const request = () => navigator.wakeLock.request("screen").then((l) => {
        if (cancelled) void l.release()
        else lock = l
      }).catch(() => undefined)
    void request()
    const onVisible = () => document.visibilityState === "visible" && void request()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      cancelled = true
      document.removeEventListener("visibilitychange", onVisible)
      void lock?.release()
    }
  }, [active])
}

type Shortcut = { keys: string[]; label: string }

export function ConsoleStatus({ status, online, awake = true }: { status: RealtimeStatus; online: boolean; awake?: boolean }) {
  useKeepAwake(awake)
  return (
    <ConsoleCard className="flex flex-col gap-3 px-5.5 py-4.5">
      <ConnectionBadge status={status} online={online} />
      <p className="flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
        <ScreenShare className="size-4 shrink-0" aria-hidden />
        Tela fica acesa durante a partida
      </p>
    </ConsoleCard>
  )
}

export function ShortcutList({ shortcuts }: { shortcuts: Shortcut[] }) {
  return (
    <section aria-labelledby="shortcuts" className="flex flex-wrap gap-x-3.5 gap-y-2 rounded-3xl border border-border px-5.5 py-4 text-xs text-faint">
      <div className="flex w-full items-center gap-2">
        <Keyboard className="size-4" aria-hidden />
        <span id="shortcuts"><SectionLabel>ATALHOS</SectionLabel></span>
      </div>
      {shortcuts.map(({ keys, label }) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          {keys.map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
          {label}
        </span>
      ))}
    </section>
  )
}
