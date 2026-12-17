import { CalendarDays, Shield, Trophy, type LucideIcon } from "lucide-react"
import type { RouteKey } from "@/core/routes/route-registry"

type NavKey = Extract<RouteKey, "matches" | "bracket" | "myTeams">
/** `mobile`: entra na barra inferior, que cabe poucos itens; o restante fica em Você. */
export type NavItem = { key: NavKey; label: string; icon: LucideIcon; mobile?: boolean }

// Só rotas registradas. A visibilidade por papel vem do `access` do registro.
export const NAV: NavItem[] = [
  { key: "matches", label: "Jogos", icon: CalendarDays, mobile: true },
  { key: "bracket", label: "Tabela", icon: Trophy, mobile: true },
  { key: "myTeams", label: "Minhas equipes", icon: Shield },
]
