"use client"

import Link from "next/link"
import { href } from "@/core/routes/route-registry"
import { useActiveSeason } from "@/features/season"
import { useTeams } from "@/features/team"
import { Avatar } from "@/shared/components/ui/avatar"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"

/** Equipes do usuário no menu completo. Enquanto carrega ou se falhar, o menu segue sem a lista. */
export function SidebarTeams() {
  const season = useActiveSeason()
  const teams = useTeams({ seasonId: season.data?.season_id, mine: true })
  if (!teams.data?.length) return null

  return (
    <div className="hidden flex-col gap-1 side:flex">
      <p className="px-2.5 pb-1.5 text-[0.6875rem] leading-3.5 font-extrabold tracking-[0.1em] text-faint uppercase">Minhas equipes</p>
      <ul>
        {teams.data.map((team) => (
          <li key={team.team_id}>
            <Link
              href={href("team", { id: team.team_id })}
              className="flex items-center gap-3 rounded-md px-2.5 py-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <Avatar size="sm" name={team.name} src={resolvePhotoSrc(team.photo)} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm leading-4.5 font-semibold">{team.name}</span>
                {team.modality_name && <span className="truncate text-xs font-semibold text-muted-foreground">{team.modality_name}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
