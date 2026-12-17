import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { modalitySport, type Sport } from "../utils/modality-sport"

// Traços do design (24×24, contorno de 1,8). Modalidade sem esporte reconhecido usa a bola de futsal.
const SHAPES: Record<Sport, ReactNode> = {
  handball: (
    <>
      <circle cx="15" cy="4.5" r="2" />
      <path d="M13 8l-4 3 2 3-3 6M13 8l3 4 3-1M11 14l4 2 1 5M6 10l3 1" />
    </>
  ),
  football: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5l3.8 2.8-1.5 4.5H9.7L8.2 10.3z" />
    </>
  ),
  basketball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8" />
    </>
  ),
  volleyball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3c-1.5 3.5-1.2 7 1 9.5M12.8 12.4c3.6.4 6.6-.8 8.1-3M12.8 12.4c-2 3-5 4.6-8.6 4.4" />
    </>
  ),
}

/** Ícone do esporte da modalidade, pelo nome ("Vôlei misto" → vôlei). */
export function ModalityIcon({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-6.5 shrink-0", className)}
    >
      {SHAPES[modalitySport(name)]}
    </svg>
  )
}
