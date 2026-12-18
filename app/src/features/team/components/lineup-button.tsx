"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ImageIcon } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { ShareDialog } from "@/features/share"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { getTeamRoster } from "../repositories/team-repository"
import type { TeamSummary } from "../schemas/team-schema"

export function LineupButton({ team }: { team: Pick<TeamSummary, "team_id" | "modality_name"> }) {
  const [open, setOpen] = useState(false)
  const roster = useQuery({ queryKey: ["teams", "roster", team.team_id], queryFn: ({ signal }) => getTeamRoster(team.team_id, signal), enabled: open })

  return (
    <>
      <Button type="button" variant="secondary" size="sm" disabled={open && roster.isPending} onClick={() => (roster.isError ? void roster.refetch() : setOpen(true))}>
        <ImageIcon aria-hidden /> Postar a escalação
      </Button>
      {open && roster.isError && <InlineError>Não foi possível carregar a escalação.</InlineError>}
      {open && roster.data && (
        <ShareDialog
          art={{
            tone: "black",
            tag: team.modality_name ?? "Intercurso",
            title: roster.data.name,
            band: "ESCALADAS",
            subtitle: "Escalação para o Intercurso",
            rows: roster.data.members.map((member, index) => `${String(index + 1).padStart(2, "0")} ${member.name}`),
          }}
          link={href("bracket")}
          filename="escalacao"
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
