import { Bell, CalendarDays, ClipboardCheck, CalendarRange, Network, Settings2, Trophy, Users, type LucideIcon } from "lucide-react"
import type { RouteKey } from "@/core/routes/route-registry"

type NavKey = Extract<RouteKey, "matches" | "bracket" | "activity" | "manageModalities" | "seasons" | "createBracket" | "manageUsers" | "registrations">
/** `mobile`: entra na barra inferior, que cabe poucos itens; o restante fica em Você. */
export type NavItem = { key: NavKey; label: string; icon: LucideIcon; mobile?: boolean }

// Só rotas registradas. A visibilidade por papel vem do `access` do registro.
export const NAV: NavItem[] = [
  { key: "matches", label: "Jogos", icon: CalendarDays, mobile: true },
  { key: "bracket", label: "Tabela", icon: Trophy, mobile: true },
  { key: "activity", label: "Atividade", icon: Bell },
  { key: "registrations", label: "Inscrições", icon: ClipboardCheck },
  { key: "manageModalities", label: "Modalidades", icon: Settings2 },
  { key: "seasons", label: "Temporadas", icon: CalendarRange },
  { key: "manageUsers", label: "Usuários", icon: Users },
]

/** Menu do painel do monitor, mostrado nas rotas de MONITOR. Hoje ainda não tem tela. */
export const MONITOR_NAV: NavItem[] = [
  { key: "registrations", label: "Inscrições", icon: ClipboardCheck, mobile: true },
  { key: "createBracket", label: "Chaves", icon: Network, mobile: true },
  { key: "seasons", label: "Temporada", icon: CalendarRange, mobile: true },
  { key: "manageModalities", label: "Modalidades", icon: Settings2, mobile: true },
  { key: "manageUsers", label: "Usuários", icon: Users },
]
