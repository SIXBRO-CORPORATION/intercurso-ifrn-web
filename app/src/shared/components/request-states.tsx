"use client"

import { useSyncExternalStore } from "react"
import { CircleAlert, RotateCw, WifiOff } from "lucide-react"
import { Button } from "@/shared/components/ui/button"
import { Empty, EmptyDescription, EmptyTitle } from "@/shared/components/ui/empty"
import { Skeleton } from "@/shared/components/ui/skeleton"

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange)
  window.addEventListener("offline", onChange)
  return () => {
    window.removeEventListener("online", onChange)
    window.removeEventListener("offline", onChange)
  }
}

export const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)

/** Esqueleto de lista em cartão: escudo, duas linhas de texto e um valor à direita. */
export function ListSkeleton({ label, count = 4 }: { label: string; count?: number }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <ul className="divide-y divide-border rounded-xl bg-card px-6 py-2" aria-hidden>
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="flex min-h-18 items-center gap-4">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <span className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </span>
            <Skeleton className="h-3.5 w-12" />
          </li>
        ))}
      </ul>
    </div>
  )
}

type ErrorStateProps = { title: string; description?: string; onRetry?: () => void }

/** Erro de carregamento. Sem internet, troca o texto pelo estado "Sem conexão". */
export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  const online = useOnline()
  const Icon = online ? CircleAlert : WifiOff
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-4 py-16 text-center">
      <span className="mb-2 grid size-16 place-items-center rounded-full bg-card">
        <Icon className="size-7" aria-hidden />
      </span>
      <p className="type-title">{online ? title : "Sem conexão"}</p>
      {(!online || description) && (
        <p className="max-w-md text-muted-foreground">{online ? description : "Confira sua conexão com a internet."}</p>
      )}
      {onRetry && (
        <Button type="button" size="lg" onClick={onRetry} className="mt-4">
          <RotateCw aria-hidden />
          Tentar de novo
        </Button>
      )}
    </div>
  )
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <Empty role="status">
      <EmptyTitle>{title}</EmptyTitle>
      {description && <EmptyDescription>{description}</EmptyDescription>}
    </Empty>
  )
}

/** Faixa de erro dentro de formulários e diálogos. */
export function InlineError({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-lg bg-danger-soft px-5 py-3.5 text-danger-text">
      {children}
    </div>
  )
}
