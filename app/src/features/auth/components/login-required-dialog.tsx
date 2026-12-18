"use client"

import { useOnline } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { LoginButton } from "./login-button"

type Props = { title: string; description: string; onClose: () => void }

/** Pede o login por cima da própria tela; o retorno do SUAP traz a pessoa de volta a ela. */
export function LoginRequiredDialog({ title, description, onClose }: Props) {
  const online = useOnline()
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {!online && (
          <p role="status" className="type-small text-center text-muted-foreground">
            Sem conexão. O botão volta sozinho.
          </p>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Agora não
          </Button>
          {online ? <LoginButton /> : <Button disabled>Entrar com SUAP</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
