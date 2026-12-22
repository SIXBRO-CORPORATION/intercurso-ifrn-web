import { Avatar } from "@/shared/components/ui/avatar"

/** Escudo da equipe; sem equipe definida, fica a interrogação. */
export function TeamCrest({ team, className }: { team: { name: string; photo: string | null } | null; className?: string }) {
  return <Avatar name={team?.name} src={team?.photo} className={className} />
}
