"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CircleUserRound, type LucideIcon } from "lucide-react"
import { canAccess } from "@/core/routes/match-route"
import { href, ROUTES } from "@/core/routes/route-registry"
import { BrandMark } from "@/features/auth/components/brand-mark"
import { LoginButton } from "@/features/auth/components/login-button"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { useActiveSeason } from "@/features/season"
import { cn } from "@/lib/utils"
import { Avatar } from "@/shared/components/ui/avatar"
import { NAV } from "../constants/nav"
import { roleLabel } from "../constants/roles"
import { SidebarTeams } from "./sidebar-teams"

const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-ring"

type Entry = { path: string; label: string; icon: LucideIcon; group?: string; mobile?: boolean }

// O item ativo é o de caminho mais longo: /partidas/gerenciar marca "Partidas", não "Jogos".
function activePath(pathname: string, entries: Entry[]) {
  return entries
    .map((entry) => entry.path)
    .filter((path) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0]
}

type NavProps = { entries: Entry[]; active?: string }

function SideLink({ entry: { path, label, icon: Icon }, active }: { entry: Entry; active?: string }) {
  return (
    <Link
      href={path}
      title={label}
      aria-current={active === path ? "page" : undefined}
      className={cn(
        "group flex size-13 items-center justify-center gap-3.5 rounded-md font-semibold text-muted-foreground hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:font-extrabold aria-[current=page]:text-foreground side:h-11 side:w-full side:justify-start side:gap-3 side:px-3",
        FOCUS,
      )}
    >
      <Icon className="size-5.5 shrink-0 text-faint group-aria-[current=page]:text-foreground" aria-hidden />
      <span className="sr-only side:not-sr-only side:whitespace-nowrap!">{label}</span>
    </Link>
  )
}

function Sidebar({ entries, active }: NavProps) {
  const { status, user } = useAuth()
  const season = useActiveSeason()
  return (
    <aside className="sticky top-0 hidden h-svh w-21 shrink-0 flex-col items-center gap-8 overflow-y-auto [scrollbar-width:none] border-r border-border px-3 py-6 rail:flex side:w-64 side:items-stretch side:px-4 side:pt-7">
      <Link href={href("matches")} aria-label="Intercurso IFRN, ir para Jogos" className={cn("rounded-md side:px-2", FOCUS)}>
        <BrandMark title={season.data?.name} />
      </Link>
      <nav aria-label="Principal" className="flex flex-col gap-1">
        {entries.filter((entry) => entry.group !== "Gestão").map((entry) => (
          <SideLink key={entry.path} entry={entry} active={active} />
        ))}
        {entries.some((entry) => entry.group === "Gestão") && (
          <p className="type-overline mt-4 px-3.5 pb-1 text-center text-faint max-side:px-0 max-side:text-[0.625rem] side:text-left">Gestão</p>
        )}
        {entries.filter((entry) => entry.group === "Gestão").map((entry) => (
          <SideLink key={entry.path} entry={entry} active={active} />
        ))}
      </nav>
      {status === "authenticated" && <SidebarTeams />}
      <div className="mt-auto">
        {status === "anonymous" && (
          <div className="hidden flex-col gap-3 rounded-lg bg-card p-4 side:flex">
            <p className="type-small text-muted-foreground">Entre para montar sua equipe e chamar o time.</p>
            <LoginButton size="sm" />
          </div>
        )}
        {status === "authenticated" && user && (
          <Link
            href={href("profile")}
            aria-label="Perfil"
            className={cn("flex items-center gap-3 rounded-full side:rounded-lg side:bg-card side:p-3", FOCUS)}
          >
            <Avatar size="md" name={user.name} tone="brand" className="border-2 border-border-strong" />
            <span className="hidden min-w-0 flex-col side:flex">
              <span className="truncate font-extrabold">{user.name}</span>
              <span className="type-small font-semibold text-muted-foreground">{roleLabel(user.role)}</span>
            </span>
          </Link>
        )}
      </div>
    </aside>
  )
}

function BottomNav({ entries, active }: NavProps) {
  return (
    <nav aria-label="Navegação inferior" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-background pb-[env(safe-area-inset-bottom)] rail:hidden">
      {entries.filter((entry) => entry.mobile).map(({ path, label, icon: Icon }) => (
        <Link
          key={path}
          href={path}
          aria-current={active === path ? "page" : undefined}
          className={cn(
            "flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-faint aria-[current=page]:font-extrabold aria-[current=page]:text-foreground",
            FOCUS,
          )}
        >
          <Icon className="size-5.5" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  const pathname = usePathname()
  const role = status === "authenticated" ? user?.role : undefined
  const entries: Entry[] = NAV.filter((item) => canAccess(ROUTES[item.key].access, role)).map(({ key, ...item }) => ({ ...item, path: ROUTES[key].path }))
  // "Você" leva ao perfil de quem entrou ou à tela de entrada do visitante.
  const you: Entry = { path: role ? ROUTES.profile.path : ROUTES.login.path, label: "Você", icon: CircleUserRound, mobile: true }
  const firstManagement = entries.findIndex((entry) => entry.group === "Gestão")
  entries.splice(firstManagement < 0 ? entries.length : firstManagement, 0, you)
  const active = activePath(pathname, entries)

  return (
    <div className="flex min-h-svh flex-1">
      <Sidebar entries={entries} active={active} />
      <main className="flex min-w-0 flex-1 flex-col max-rail:pb-16">{children}</main>
      <BottomNav entries={entries} active={active} />
    </div>
  )
}
