import Image from "next/image"
import logo from "@/assets/logo-intercurso_branca.png"

const BADGES = {
  MONITOR: "bg-warning-soft text-warning",
  ADMIN: "bg-sand text-primary-foreground",
}

/** Marca do menu lateral; no menu só com ícones fica apenas o símbolo. Nos painéis de monitor e admin, o selo substitui o campus. */
export function BrandMark({ title = "Intercurso", badge }: { title?: string; badge?: keyof typeof BADGES }) {
  return (
    <span className="flex items-center gap-3">
      <Image src={logo} alt="" width={32} height={56} className="h-14 w-auto" />
      <span className={badge ? "hidden min-w-0 flex-col gap-1 side:flex" : "hidden min-w-0 flex-col side:flex"}>
        <span className="text-[1.0625rem] leading-5.5 font-extrabold">{title}</span>
        {badge ? (
          <span className={`self-start rounded-xs px-[7px] py-px text-[0.6875rem] leading-4 font-extrabold tracking-[0.06em] ${BADGES[badge]}`}>{badge}</span>
        ) : (
          <span className="type-small font-semibold text-muted-foreground">Pau dos Ferros</span>
        )}
      </span>
    </span>
  )
}
