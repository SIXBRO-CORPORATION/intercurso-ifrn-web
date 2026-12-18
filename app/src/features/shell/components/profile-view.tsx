"use client"

import Link from "next/link"
import { Award, BellRing, ChevronRight, History, LogOut } from "lucide-react"
import { canAccess, hasRole } from "@/core/routes/match-route"
import { href, ROUTES } from "@/core/routes/route-registry"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { disablePush } from "@/features/notifications"
import { useMyProfile } from "@/features/users"
import { Page } from "@/shared/components/page"
import { ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Avatar } from "@/shared/components/ui/avatar"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Card, CardHeader } from "@/shared/components/ui/card"
import { MONITOR_NAV, NAV } from "../constants/nav"
import { roleLabel } from "../constants/roles"
import { useViewMode } from "../hooks/use-view-mode"

export function ProfileView() {
  const { logout, user: session } = useAuth()
  const profile = useMyProfile()
  const viewMode = useViewMode(session?.userId)

  if (profile.status === "loading") return <Page title="Você"><ListSkeleton label="Carregando perfil" count={3} /></Page>
  if (profile.status === "error") return <Page title="Você"><ErrorState title="Não foi possível carregar seu perfil" /></Page>

  const { user, fields } = profile
  const items = [
    ...(viewMode === "monitor" && hasRole(user.role, "MONITOR") ? MONITOR_NAV : NAV).filter((item) => canAccess(ROUTES[item.key].access, user.role)),
    { key: "badges" as const, label: "Conquistas", icon: Award },
    { key: "retrospective" as const, label: "Retrospectiva", icon: History },
    { key: "notificationSettings" as const, label: "Avisos", icon: BellRing },
  ]
  // Quem sai não deixa este navegador recebendo os avisos dele; falha aqui não impede a saída.
  const leave = async () => {
    await disablePush().catch(() => {})
    await logout()
  }

  return (
    <Page
      title="Você"
      actions={
        <Button variant="secondary" onClick={() => void leave()}>
          <LogOut aria-hidden /> Sair
        </Button>
      }
    >
      <div className="flex flex-wrap items-start gap-8">
        <section aria-label="Perfil" className="flex max-w-105 min-w-0 flex-[1_1_20rem] flex-col items-center gap-4 rounded-2xl bg-card px-6 py-8 text-center max-side:max-w-none">
          <Avatar size="2xl" name={user.name} tone="brand" className="border-2 border-border-strong" />
          <div className="flex flex-col items-center gap-1.5">
            <h2 className="text-[1.625rem] leading-8 font-extrabold">{user.name}</h2>
            <span className="type-small flex items-center gap-2 font-semibold text-muted-foreground">
              Pau dos Ferros <Badge>{roleLabel(user.role)}</Badge>
            </span>
          </div>
          <dl className="w-full">
            {fields.map(({ label, value }) => (
              <div key={label} className="flex min-h-13 items-center justify-between gap-3 border-t border-border">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 text-right font-semibold break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="flex min-w-0 flex-[2_1_32rem] flex-col gap-8 max-md:basis-full">
          <section className="flex flex-col gap-4 rounded-2xl border border-live-strong bg-card p-6 md:p-8">
            <p className="type-overline text-live">Sua equipe</p>
            <h2 className="text-[1.75rem] leading-8.5 font-extrabold">Crie uma equipe e chame o time.</h2>
            <p className="max-w-140 text-muted-foreground">
              Uma equipe por modalidade. Dá para estar em mais de uma.
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Button asChild>
                <Link href={href("myTeams")}>Minhas equipes</Link>
              </Button>
            </div>
          </section>

          <Card>
            <CardHeader title="Campeonato" />
            <ul className="px-6 pb-3">
              {items.map(({ key, label, icon: Icon }) => (
                <li key={key} className="border-t border-border">
                  <Link
                    href={ROUTES[key].path}
                    className="flex min-h-14 items-center gap-3.5 font-semibold outline-none hover:text-text-secondary focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
                  >
                    <Icon className="size-5 text-faint" aria-hidden />
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="size-5 text-faint" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </Page>
  )
}
