"use client"

import { useState } from "react"
import { UserX } from "lucide-react"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogIcon, DialogTitle } from "@/shared/components/ui/dialog"
import { LoginButton } from "./login-button"

/** Volta do SUAP com erro: abre sobre a tela de entrada. */
export function LoginErrorDialog({ message }: { message: string }) {
  const [open, setOpen] = useState(true)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogIcon>
          <UserX />
        </DialogIcon>
        <DialogTitle>Não deu para entrar</DialogTitle>
        <DialogDescription>{message}</DialogDescription>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Agora não
          </Button>
          <LoginButton>Tentar de novo</LoginButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
