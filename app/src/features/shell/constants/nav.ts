import { CalendarDays, CalendarRange, Medal, Settings2, Shield, Timer, Trophy, type LucideIcon } from "lucide-react"
import type { RouteKey } from "@/core/routes/route-registry"

type NavKey = Extract<RouteKey, "matches" | "bracket" | "modalities" | "manageModalities" | "myTeams" | "manageMatches" | "seasons">
/** `mobile`: entra na barra inferior, que cabe poucos itens; o restante fica em Você. */
export type NavItem = { key: NavKey; label: string; icon: LucideIcon; group: "Campeonato" | "Gestão"; mobile?: boolean }

// Só rotas registradas. A visibilidade por papel vem do `access` do registro.
export const NAV: NavItem[] = [
  { key: "matches", label: "Jogos", icon: CalendarDays, group: "Campeonato", mobile: true },
  { key: "bracket", label: "Tabela", icon: Trophy, group: "Campeonato", mobile: true },
  { key: "modalities", label: "Modalidades", icon: Medal, group: "Campeonato", mobile: true },
  { key: "myTeams", label: "Minhas equipes", icon: Shield, group: "Campeonato" },
  { key: "manageMatches", label: "Partidas", icon: Timer, group: "Gestão", mobile: true },
  { key: "seasons", label: "Temporadas", icon: CalendarRange, group: "Gestão" },
  { key: "manageModalities", label: "Gerenciar modalidades", icon: Settings2, group: "Gestão" },
]
