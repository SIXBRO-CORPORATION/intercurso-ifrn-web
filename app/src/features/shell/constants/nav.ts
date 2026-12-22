import { Users, type LucideIcon } from "lucide-react"
import type { RouteKey } from "@/core/routes/route-registry"
import type { ViewMode } from "../hooks/use-view-mode"
import { ActivityIcon, BracketsIcon, GamesIcon, HomeIcon, ModalitiesIcon, RegistrationsIcon, SeasonIcon, TableIcon, TodayIcon } from "./icons"

type NavKey = Extract<RouteKey, "studentHome" | "matches" | "bracket" | "activity" | "manageModalities" | "seasons" | "monitorMatches" | "createBracket" | "manageUsers" | "registrations">
/** `mobile`: entra na barra inferior, que cabe poucos itens; o restante fica em Você. */
export type NavItem = { key: NavKey; label: string; icon: LucideIcon; mobile?: boolean; /** Título do grupo, mostrado acima do item na barra lateral. */ group?: string }

// Só rotas registradas. A visibilidade por papel vem do `access` do registro.
const STUDENT_NAV: NavItem[] = [
  { key: "studentHome", label: "Início", icon: HomeIcon, mobile: true },
  { key: "matches", label: "Jogos", icon: GamesIcon, mobile: true },
  { key: "bracket", label: "Tabela", icon: TableIcon, mobile: true },
  { key: "activity", label: "Atividade", icon: ActivityIcon },
]

const MONITOR_NAV: NavItem[] = [
  { key: "monitorMatches", label: "Hoje", icon: TodayIcon, mobile: true },
  { key: "registrations", label: "Inscrições", icon: RegistrationsIcon, mobile: true },
  { key: "createBracket", label: "Chaves", icon: BracketsIcon, mobile: true },
]

const ADMIN_NAV: NavItem[] = [
  ...MONITOR_NAV,
  { key: "seasons", label: "Temporada", icon: SeasonIcon, mobile: true, group: "Organização" },
  { key: "manageModalities", label: "Modalidades", icon: ModalitiesIcon },
  { key: "manageUsers", label: "Usuários", icon: Users },
]

export const NAV_BY_VIEW: Record<ViewMode, NavItem[]> = { student: STUDENT_NAV, monitor: MONITOR_NAV, admin: ADMIN_NAV }
