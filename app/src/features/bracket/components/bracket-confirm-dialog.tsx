"use client"

import type { ReactNode } from "react"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"

type Props = {
  title: string
  description: ReactNode
  confirmLabel: string
  pendingLabel: string
  pending: boolean
  error: string | null
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function BracketConfirmDialog({ title, description, confirmLabel, pendingLabel, pending, error, danger, onConfirm, onClose }: Props) {
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {error && (
          <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger-text">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant={danger ? "danger" : "default"} disabled={pending} onClick={onConfirm}>
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
