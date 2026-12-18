import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1.5 rounded-xs px-[7px] py-px text-[0.6875rem] leading-4 font-extrabold whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "bg-selected text-text-secondary",
        success: "bg-live-soft text-live",
        warning: "bg-warning-soft text-warning",
        danger: "bg-danger-soft text-danger-text",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
