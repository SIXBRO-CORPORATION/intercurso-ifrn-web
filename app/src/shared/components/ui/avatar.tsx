import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Avatar as AvatarPrimitive } from "radix-ui"
import { crestTone } from "@/shared/utils/crest-tone"

const avatarVariants = cva("relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-extrabold tracking-[0.02em] uppercase", {
  variants: {
    tone: {
      crest: "bg-crest text-foreground",
      brand: "bg-muted text-foreground",
      monitor: "bg-warning-soft text-warning",
    },
    size: {
      xs: "size-7 text-[0.625rem]",
      sm: "size-8 text-[0.6875rem]",
      default: "size-10 text-xs",
      md: "size-11 text-sm",
      lg: "size-14 text-lg md:size-18 md:text-[1.375rem]",
      xl: "size-16 text-xl md:size-24 md:text-3xl",
      "2xl": "size-30 text-[2.0625rem]",
    },
  },
  defaultVariants: {
    tone: "crest",
    size: "default",
  },
})

function initials(name: string | undefined) {
  const words = name?.trim().split(/\s+/) ?? []
  return (words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0]?.slice(0, 2)) || "?"
}

type AvatarProps = React.ComponentProps<typeof AvatarPrimitive.Root> &
    VariantProps<typeof avatarVariants> & {
  /** Atalho: iniciais do nome como fallback e, se houver `src`, a imagem por cima. */
  name?: string
  src?: string | null
}

function Avatar({ name, src, tone, size, className, children, ...props }: AvatarProps) {
  return (
      <AvatarPrimitive.Root aria-hidden data-slot="avatar" className={cn(avatarVariants({ tone, size }), tone !== "brand" && tone !== "monitor" && crestTone(name), className)} {...props}>
        {children ?? (
            <>
              {src && <AvatarImage src={src} />}
              <AvatarFallback>{initials(name)}</AvatarFallback>
            </>
        )}
      </AvatarPrimitive.Root>
  )
}

function AvatarImage({ className, alt = "", ...props }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return <AvatarPrimitive.Image data-slot="avatar-image" alt={alt} className={cn("aspect-square size-full object-cover", className)} {...props} />
}

function AvatarFallback({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return <AvatarPrimitive.Fallback data-slot="avatar-fallback" className={cn("grid size-full place-items-center", className)} {...props} />
}

export { Avatar, AvatarImage, AvatarFallback }
