import type { RouteEntry } from "./types"

export const ROUTES = {
  home: { path: "/", access: "public" },
  studentHome: { path: "/inicio", access: "public" },
  login: { path: "/login", access: "public" },
  authCallback: { path: "/auth/callback", access: "public" },
  matches: { path: "/partidas", access: "public" },
  match: { path: "/partidas/:id", access: "public" },
  bracket: { path: "/chaveamento", access: "public" },
  matchConsole: { path: "/partidas/:id/mesa", access: { minRole: "MONITOR" } },
  matchCorrections: { path: "/partidas/:id/corrigir", access: { minRole: "MONITOR" } },
  monitorMatches: { path: "/hoje", access: { minRole: "MONITOR" } },
  createBracket: { path: "/chaveamento/novo", access: { minRole: "MONITOR" } },
  manageModalities: { path: "/modalidades/gerenciar", access: { minRole: "MONITOR" } },
  createModality: { path: "/modalidades/nova", access: { minRole: "MONITOR" } },
  seasons: { path: "/temporadas", access: { minRole: "MONITOR" } },
  seasonCreate: { path: "/temporadas/nova", access: { minRole: "MONITOR" } },
  season: { path: "/temporadas/:id", access: { minRole: "MONITOR" } },
  registrations: { path: "/inscricoes", access: { minRole: "MONITOR" } },
  donationDesk: { path: "/inscricoes/balcao", access: { minRole: "MONITOR" } },
  registration: { path: "/inscricoes/:id", access: { minRole: "MONITOR" } },
  manageUsers: { path: "/usuarios", access: { minRole: "ADMIN" } },
  retrospective: { path: "/retrospectiva", access: "public" },
  teamRetrospective: { path: "/retrospectiva/equipes/:id", access: { minRole: "USER" } },
  badges: { path: "/conquistas", access: { minRole: "USER" } },
  myTeams: { path: "/equipes", access: { minRole: "USER" } },
  createTeam: { path: "/equipes/nova", access: { minRole: "USER" } },
  team: { path: "/equipes/:id", access: { minRole: "USER" } },
  teamCall: { path: "/equipes/:id/convite", access: { minRole: "USER" } },
  teamInvite: { path: "/convite/:token", access: { minRole: "USER" } },
  profile: { path: "/perfil", access: { minRole: "USER" } },
  activity: { path: "/atividade", access: { minRole: "USER" } },
  notificationSettings: { path: "/perfil/avisos", access: { minRole: "USER" } },
} as const satisfies Record<string, RouteEntry>

export type RouteKey = keyof typeof ROUTES

type ParamNames<P extends string> = P extends `${string}:${infer Rest}`
  ? Rest extends `${infer Name}/${infer Tail}`
    ? Name | ParamNames<`/${Tail}`>
    : Rest
  : never

type PathOf<K extends RouteKey> = (typeof ROUTES)[K]["path"]

export function href<K extends RouteKey>(
  key: K,
  ...args: [ParamNames<PathOf<K>>] extends [never] ? [] : [params: Record<ParamNames<PathOf<K>>, string>]
): string {
  const params = (args[0] ?? {}) as Record<string, string>
  return ROUTES[key].path.replace(/:(\w+)/g, (_, name: string) => encodeURIComponent(params[name]))
}
