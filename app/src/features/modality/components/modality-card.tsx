import Link from "next/link"
import { href } from "@/core/routes/route-registry"
import { ChevronRight, Mars, Venus, VenusAndMars, type LucideIcon } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar"
import { Badge } from "@/shared/components/ui/badge"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"
import type { GenderMode, Modality } from "../schemas/modality-schema"
import { getGenderModeLabel, getGenderRequirements, getTeamSizeLabel } from "../utils/modality-rules"

const GENDER_ICONS: Record<GenderMode, LucideIcon> = {
  MALE: Mars,
  FEMALE: Venus,
  MIXED: VenusAndMars,
}

export function ModalityCard({ modality }: { modality: Modality }) {
  const Icon = GENDER_ICONS[modality.gender_mode]
  const requirements = getGenderRequirements(modality)
  const photo = resolvePhotoSrc(modality.photo)
  const headingId = `modality-${modality.modality_id}`

  return (
    <article aria-labelledby={headingId} className="h-full">
      <Link
        href={href("modalityTeams", { id: modality.modality_id })}
        className="flex h-full flex-col gap-4 rounded-xl bg-card p-6 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
      >
        <Avatar className="size-12">
          {photo && <AvatarImage src={photo} />}
          <AvatarFallback>
            <Icon className="size-6" />
          </AvatarFallback>
        </Avatar>
        <span className="flex flex-1 flex-col gap-1">
          <h2 id={headingId} className="type-h2">{modality.name}</h2>
          <span className="text-muted-foreground">
            {getGenderModeLabel(modality.gender_mode)}, {getTeamSizeLabel(modality)}
          </span>
        </span>
        {requirements.length > 0 && (
          <ul aria-label="Composição por gênero" className="flex flex-wrap gap-1.5">
            {requirements.map((requirement) => (
              <li key={requirement}>
                <Badge>{requirement}</Badge>
              </li>
            ))}
          </ul>
        )}
        <span className="flex items-center justify-between border-t border-border pt-4 text-sm font-bold">
          Ver times
          <ChevronRight className="size-5 text-faint" aria-hidden />
        </span>
      </Link>
    </article>
  )
}
