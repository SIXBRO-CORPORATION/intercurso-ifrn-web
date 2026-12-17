"use client"

import * as React from "react"
import { cn } from "cn"
import { X } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

function Dialog(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] max-w-[28.75rem] -translate-x-1/2 -translate-y-1/2 gap-3 overflow-y-auto rounded-3xl border border-border bg-popover px-6 pt-10 pb-7 text-popover-foreground outline-hidden sm:px-10",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label="Fechar janela"
          className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-muted text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
        >
          <X className="size-4.5" aria-hidden />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

/** Círculo com ícone no topo dos diálogos de confirmação e de erro. */
function DialogIcon({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden className="mx-auto mb-2 grid size-16 place-items-center rounded-full bg-muted [&_svg]:size-7">
      {children}
    </span>
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn("type-title text-center", className)} {...props} />
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("type-body text-center text-muted-foreground", className)}
      {...props}
    />
  )
}

/** A ação principal vem por último no JSX e aparece primeiro; a secundária vira texto logo abaixo. */
function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("mt-4 flex flex-col-reverse gap-2 *:h-13 *:w-full *:text-base *:data-[variant=secondary]:h-11 *:data-[variant=secondary]:bg-transparent *:data-[variant=secondary]:text-[0.9375rem]", className)}
      {...props}
    />
  )
}

export { Dialog, DialogContent, DialogIcon, DialogTitle, DialogDescription, DialogFooter }
