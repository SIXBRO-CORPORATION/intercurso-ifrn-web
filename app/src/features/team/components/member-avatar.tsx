import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar"
import { resolvePhotoSrc } from "@/shared/utils/photo-src"

function initials(name: string) {
    const words = name.trim().split(/\s+/)
    return ((words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0]?.slice(0, 2)) || "?").toUpperCase()
}

type Props = { teamName: string; name: string; photo?: string | null; size?: "xs" | "sm" | "default" | "md"; className?: string; ring?: boolean }

/** Integrante com as cores do escudo do time; `ring` destaca quem acabou de chegar. */
export function MemberAvatar({ teamName, name, photo, size = "md", className, ring }: Props) {
    const src = resolvePhotoSrc(photo)
    return (
        <Avatar name={teamName} size={size} className={cn(ring && "ring-3 ring-live", className)}>
            {src && <AvatarImage src={src} />}
            <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
    )
}
