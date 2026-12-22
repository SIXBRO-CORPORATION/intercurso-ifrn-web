import { Bell, CalendarDays, ListOrdered, ClipboardCheck, CalendarRange, Flag, Network, Settings2, Trophy, Users, type LucideIcon } from "lucide-react"
import type { RouteKey } from "@/core/routes/route-registry"

type NavKey = Extract<RouteKey, "matches" | "bracket" | "activity" | "manageModalities" | "seasons" | "monitorMatches" | "createBracket" | "manageUsers" | "registrations">
/** `mobile`: entra na barra inferior, que cabe poucos itens; o restante fica em Você. */
export type NavItem = { key: NavKey; label: string; icon: LucideIcon; mobile?: boolean; /** Título do grupo, mostrado acima do item na barra lateral. */ group?: string }

// Só rotas registradas. A visibilidade por papel vem do `access` do registro.
export const NAV: NavItem[] = [
  { key: "matches", label: "Jogos", icon: CalendarDays, mobile: true },
  { key: "bracket", label: "Tabela", icon: Trophy, mobile: true },
  { key: "activity", label: "Atividade", icon: Bell },
]

/** Menu do painel do monitor, mostrado no modo monitor. */
export const MONITOR_NAV: NavItem[] = [
  { key: "monitorMatches", label: "Hoje", icon: Flag, mobile: true },
  { key: "matches", label: "Partidas", icon: ListOrdered },
  { key: "registrations", label: "Inscrições", icon: ClipboardCheck, mobile: true },
  { key: "createBracket", label: "Chaves", icon: Network, mobile: true },
  { key: "seasons", label: "Temporada", icon: CalendarRange, mobile: true, group: "Organização" },
  { key: "manageModalities", label: "Modalidades", icon: Settings2 },
  { key: "manageUsers", label: "Usuários", icon: Users },
]
