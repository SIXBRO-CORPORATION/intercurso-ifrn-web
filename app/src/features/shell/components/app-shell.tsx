"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CircleUserRound, Eye, Flag, type LucideIcon } from "lucide-react"
import { canAccess, findRoute, hasRole } from "@/core/routes/match-route"
import { href, ROUTES } from "@/core/routes/route-registry"
import { BrandMark } from "@/features/auth/components/brand-mark"
import { LoginButton } from "@/features/auth/components/login-button"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { useActiveSeason } from "@/features/season"
import { cn } from "@/lib/utils"
import { Avatar } from "@/shared/components/ui/avatar"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { MONITOR_NAV, NAV } from "../constants/nav"
import { roleLabel } from "../constants/roles"
import { setViewMode, useViewMode } from "../hooks/use-view-mode"
import { SidebarTeams } from "./sidebar-teams"

const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-ring"

type Entry = { path: string; label: string; icon: LucideIcon; mobile?: boolean; group?: string }

/** Mesa e Corrigir lances fazem parte do Hoje: o item dele fica marcado nessas rotas. */
const TODAY_PATHS: string[] = [ROUTES.matchConsole.path, ROUTES.matchCorrections.path]

function activePath(pathname: string, entries: Entry[]) {
  const route = findRoute(pathname)
  if (route && TODAY_PATHS.includes(route.path)) return ROUTES.monitorMatches.path
  return entries.find(({ path }) => pathname === path || pathname.startsWith(`${path}/`))?.path
}

type NavProps = { entries: Entry[]; active?: string; monitor?: boolean }

function SideLink({ entry: { path, label, icon: Icon, group }, active }: { entry: Entry; active?: string }) {
  return (
    <>
      {group && <span className="mt-3.5 mb-1 hidden px-3.5 text-[0.6875rem] font-extrabold tracking-[0.1em] text-faint uppercase side:block">{group}</span>}
      <Link
        href={path}
        title={label}
        aria-current={active === path ? "page" : undefined}
        className={cn(
          "group flex size-13 items-center justify-center gap-3.5 rounded-md font-semibold text-muted-foreground hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:font-extrabold aria-[current=page]:text-foreground side:h-11 side:w-full side:justify-start side:gap-3.5 side:px-3.5",
          FOCUS,
        )}
      >
        <Icon className="size-5.5 shrink-0 text-faint group-aria-[current=page]:text-foreground" aria-hidden />
        <span className="sr-only side:not-sr-only side:whitespace-nowrap!">{label}</span>
      </Link>
    </>
  )
}

function Sidebar({ entries, active, monitor }: NavProps) {
  const { status, user } = useAuth()
  const season = useActiveSeason()
  const other = monitor
    ? { label: "Ver como aluno", icon: Eye, mode: "student" as const, path: href("matches") }
    : { label: "Ver como monitor", icon: Flag, mode: "monitor" as const, path: href("monitorMatches") }
  const canSwitch = status === "authenticated" && hasRole(user?.role, "MONITOR")
  return (
    <aside className="sticky top-0 hidden h-svh w-21 shrink-0 flex-col items-center gap-8 overflow-y-auto [scrollbar-width:none] border-r border-border px-3 py-6 rail:flex side:w-64 side:items-stretch side:px-4 side:pt-7">
      <Link
        href={monitor ? href("seasons") : href("matches")}
        aria-label={monitor ? "Intercurso IFRN, painel do monitor" : "Intercurso IFRN, ir para Jogos"}
        className={cn("rounded-md side:px-1.5", FOCUS)}
      >
        <BrandMark title={season.data?.name} monitor={monitor} />
      </Link>
      <nav aria-label={monitor ? "Navegação do monitor" : "Principal"} className="flex flex-col gap-1">
        {/* Enquanto o papel não é conhecido, mostra todos os itens como esqueleto para o menu não crescer depois. */}
        {status === "loading"
          ? entries.map(({ path }) => (
              <div key={path} aria-hidden className="flex size-13 items-center justify-center side:h-11 side:w-full side:justify-start side:gap-3.5 side:px-3.5">
                <Skeleton className="size-5.5 shrink-0 rounded-sm" />
                <Skeleton className="hidden h-4 w-28 side:block" />
              </div>
            ))
          : entries.map((entry) => <SideLink key={entry.path} entry={entry} active={active} />)}
      </nav>
      <div className="mt-auto flex flex-col gap-8">
        {status === "authenticated" && !monitor && <SidebarTeams />}
        {status === "anonymous" && (
          <div className="hidden flex-col gap-3 rounded-lg bg-card p-4 side:flex">
            <p className="type-small text-muted-foreground">Entre para montar sua equipe e chamar o time.</p>
            <LoginButton size="sm" />
          </div>
        )}
        {status === "authenticated" && user && (
          <div className="flex flex-col gap-2">
            {canSwitch && (
              <Link
                href={other.path}
                title={other.label}
                onClick={(event) => {
                  // Abrir em outra aba não troca a visão desta.
                  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) setViewMode(other.mode, user.userId)
                }}
                className={cn(
                  "group flex size-13 items-center justify-center gap-3.5 rounded-md text-sm font-semibold text-muted-foreground hover:text-foreground side:h-11 side:w-full side:justify-start side:px-3.5",
                  FOCUS,
                )}
              >
                <other.icon className="size-5.5 shrink-0 text-faint group-hover:text-foreground" aria-hidden />
                <span className="sr-only side:not-sr-only side:whitespace-nowrap!">{other.label}</span>
              </Link>
            )}
            <Link
              href={href("profile")}
              aria-label="Perfil"
              className={cn("flex items-center gap-3 rounded-full side:rounded-lg side:bg-card side:p-3", FOCUS)}
            >
              <Avatar size="md" name={user.name} tone="brand" className="border-2 border-live" />
              <span className="hidden min-w-0 flex-col side:flex">
                <span className="truncate font-extrabold">{user.name}</span>
                <span className="type-small font-semibold text-muted-foreground">{roleLabel(user.role)}</span>
              </span>
            </Link>
          </div>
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
  const monitor = useViewMode(user?.userId) === "monitor" && hasRole(role, "MONITOR")
  const entries: Entry[] = (monitor ? MONITOR_NAV : NAV)
    .filter((item) => status === "loading" || canAccess(ROUTES[item.key].access, role))
    .map(({ key, ...item }) => ({ ...item, path: ROUTES[key].path }))
  // "Você" leva ao perfil de quem entrou ou à tela de entrada do visitante. No painel do monitor, o perfil fica no rodapé do menu.
  const you: Entry = { path: role ? ROUTES.profile.path : ROUTES.login.path, label: "Você", icon: CircleUserRound, mobile: true }
  const sideEntries = monitor ? entries : [...entries, you]
  const bottomEntries = [...entries, you]
  const active = activePath(pathname, bottomEntries)

  return (
    <div className="flex min-h-svh flex-1">
      <Sidebar entries={sideEntries} active={active} monitor={monitor} />
      <main className="flex min-w-0 flex-1 flex-col max-rail:pb-16">{children}</main>
      <BottomNav entries={bottomEntries} active={active} />
    </div>
  )
}
