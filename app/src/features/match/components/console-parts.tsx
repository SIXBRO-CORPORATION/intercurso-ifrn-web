import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { RealtimeStatus } from "@/core/realtime/types"

/** Tecla de atalho ao lado do rótulo do botão. */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd className={cn("inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-md border border-border-strong bg-background px-1.5 text-xs font-extrabold text-muted-foreground", className)}>
      {children}
    </kbd>
  )
}

export function ConsoleCard({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("rounded-3xl bg-card", className)} {...props} />
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="text-xs font-extrabold tracking-widest text-faint">{children}</h2>
}

const CONNECTION: Record<RealtimeStatus, { label: string; live: boolean }> = {
  open: { label: "Conectado", live: true },
  connecting: { label: "Conectando", live: false },
  reconnecting: { label: "Reconectando", live: false },
  closed: { label: "Sem conexão", live: false },
}

export function ConnectionBadge({ status, online = true }: { status: RealtimeStatus; online?: boolean }) {
  const { label, live } = online ? CONNECTION[status] : CONNECTION.closed
  return (
    <span className="inline-flex items-center gap-2 text-[0.8125rem] font-bold text-muted-foreground">
      <span aria-hidden className={cn("size-2 rounded-full", live ? "bg-live" : "bg-faint")} />
      {label}
    </span>
  )
}
