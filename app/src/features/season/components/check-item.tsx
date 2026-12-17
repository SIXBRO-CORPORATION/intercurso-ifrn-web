import type { ReactNode } from "react"
import { Check, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

/** Item de checklist: círculo verde com check quando pronto; traço cinza quando falta. */
export function CheckItem({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className={cn("flex items-center gap-3 type-body font-semibold", !ok && "text-muted-foreground")}>
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border-[1.5px]", ok ? "border-live text-live" : "border-border-strong")}>
        {ok ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <Minus className="size-4" aria-hidden />}
      </span>
      {children}
    </li>
  )
}
