import * as React from "react"
import { cn } from "@/lib/utils"

function Chip({
  selected = false,
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "type"> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      data-slot="chip"
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[0.8125rem] font-bold whitespace-nowrap transition duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring",
        selected ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-selected",
        className,
      )}
      {...props}
    />
  )
}

export { Chip }
