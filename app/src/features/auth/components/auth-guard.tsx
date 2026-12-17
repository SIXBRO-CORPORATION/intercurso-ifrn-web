"use client"

import { useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { href } from "@/core/routes/route-registry"
import { pageClass } from "@/shared/components/page"
import { ListSkeleton } from "@/shared/components/request-states"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { saveReturnPath } from "@/infrastructure/storage/return-to-storage"
import { useAuth } from "../contexts/auth-context"

export function AuthGuard({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (status === "anonymous") {
      saveReturnPath(window.location.pathname + window.location.search)
      router.replace(href("login"))
    }
  }, [status, router])

  if (status !== "authenticated") {
    return (
      <div className={pageClass}>
        <Skeleton className="h-10 w-48" aria-hidden />
        <ListSkeleton label="Confirmando sua conta…" />
      </div>
    )
  }

  return <>{children}</>
}
