"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { Lock } from "lucide-react"
import { canAccess, findRoute } from "@/core/routes/match-route"
import { useAuth } from "../contexts/auth-context"

export function PermissionDenied() {
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-20 text-center">
      <span className="mb-2 grid size-16 place-items-center rounded-full bg-card">
        <Lock className="size-7" aria-hidden />
      </span>
      <p className="type-title">Esta área é da organização</p>
      <p className="max-w-md text-muted-foreground">Você não tem permissão para acessar esta página.</p>
    </div>
  )
}

export function AccessGate({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const route = findRoute(usePathname())

  if (!route || !canAccess(route.access, user?.role)) return <PermissionDenied />
  return <>{children}</>
}
