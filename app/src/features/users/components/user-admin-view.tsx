"use client"

import { useRef, useState, type ComponentProps, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Plus } from "lucide-react"
import { useForm } from "react-hook-form"
import { FormField, formFieldClass } from "@/shared/components/form-field"
import { Page } from "@/shared/components/page"
import { InlineError } from "@/shared/components/request-states"
import { Alert, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { ROLE_LABELS } from "../constants"
import { useCreateUser, useUpdateUser } from "../hooks/use-user-mutations"
import {
  createUserFormSchema,
  editUserFormSchema,
  STAFF_ROLES,
  USER_ROLES,
  type CreateUserFormInput,
  type CreateUserInput,
  type EditUserFormInput,
  type EditUserValues,
  type UpdateUserInput,
  type User,
} from "../schemas/user-schema"
import { userChanges } from "../utils/user-changes"
import { parseUserError } from "../utils/user-error"
import { UserList } from "./user-list"

function TextField({ id, label, error, ...props }: ComponentProps<"input"> & { id: string; label: string; error?: string }) {
  return (
    <FormField id={id} label={label} error={error}>
      <input id={id} className={formFieldClass} autoComplete="off" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props} />
    </FormField>
  )
}

function SelectField({ id, label, error, ...props }: ComponentProps<"select"> & { id: string; label: string; error?: string }) {
  return (
    <FormField id={id} label={label} error={error}>
      <select id={id} className={formFieldClass} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props} />
    </FormField>
  )
}

/** Fechar no meio da gravação perderia o resultado dela. */
function FormDialog({ busy, onClose, children }: { busy: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      {/* O foco volta por `UserAdminView`: sem `DialogTrigger`, o Radix o deixaria no `body`. */}
      <DialogContent layout="form" closeDisabled={busy} onCloseAutoFocus={(event) => event.preventDefault()}>
        {children}
      </DialogContent>
    </Dialog>
  )
}

function Actions({ busy, label, busyLabel, onCancel }: { busy: boolean; label: string; busyLabel: string; onCancel: () => void }) {
  return (
    <DialogFooter>
      <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>
        Cancelar
      </Button>
      <Button type="submit" disabled={busy}>
        {busy ? busyLabel : label}
      </Button>
    </DialogFooter>
  )
}

function CreateUserDialog({ onClose, onDone }: { onClose: () => void; onDone: (message: string) => void }) {
  const create = useCreateUser()
  const form = useForm<CreateUserFormInput, unknown, CreateUserInput>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { name: "", email: "", cpf: "", matricula: "", role: "MONITOR" },
  })
  const server = create.isError ? parseUserError(create.error).fields : {}
  const err = (name: keyof CreateUserFormInput) => form.formState.errors[name]?.message ?? server[name]
  const submit = form.handleSubmit(
    (values) => create.mutate(values, { onSuccess: (user) => onDone(`${user.name} foi criado como ${ROLE_LABELS[user.role]}.`) }),
    () => create.reset(),
  )

  return (
    <FormDialog busy={create.isPending} onClose={onClose}>
      <DialogTitle>Novo usuário</DialogTitle>
      <DialogDescription>Para monitores e admins. Alunos entram pelo SUAP.</DialogDescription>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <fieldset disabled={create.isPending} className="space-y-4">
          <TextField id="new-name" label="Nome" error={err("name")} {...form.register("name")} />
          <TextField id="new-email" label="E-mail (opcional)" type="email" error={err("email")} {...form.register("email")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField id="new-cpf" label="CPF" inputMode="numeric" error={err("cpf")} {...form.register("cpf")} />
            <TextField id="new-matricula" label="Matrícula" inputMode="numeric" error={err("matricula")} {...form.register("matricula")} />
          </div>
          <SelectField id="new-role" label="Papel" error={err("role")} {...form.register("role")}>
            {STAFF_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </SelectField>
        </fieldset>
        {create.isError && <InlineError>{parseUserError(create.error).message}</InlineError>}
        <Actions busy={create.isPending} label="Criar usuário" busyLabel="Criando…" onCancel={onClose} />
      </form>
    </FormDialog>
  )
}

function EditUserDialog({ user, onClose, onDone }: { user: User; onClose: () => void; onDone: (message: string) => void }) {
  const update = useUpdateUser()
  const [confirming, setConfirming] = useState<UpdateUserInput | null>(null)
  const [unchanged, setUnchanged] = useState(false)
  const form = useForm<EditUserFormInput, unknown, EditUserValues>({
    resolver: zodResolver(editUserFormSchema),
    defaultValues: { name: user.name, email: user.email ?? "", role: user.role, atleta: user.atleta ? "true" : "false", active: user.active ? "true" : "false" },
  })
  const server = update.isError ? parseUserError(update.error).fields : {}
  const err = (name: keyof EditUserFormInput) => form.formState.errors[name]?.message ?? server[name]
  const send = (input: UpdateUserInput) => update.mutate(input, { onSuccess: (saved) => onDone(`Alterações de ${saved.name} salvas.`) })
  const submit = form.handleSubmit(
    (values) => {
      update.reset()
      setUnchanged(false)
      // O backend não apaga e-mail: campo vazio seria ignorado em silêncio.
      if (user.email && !values.email) return form.setError("email", { message: "O e-mail não pode ser removido." })
      const changes = userChanges(user, values)
      setUnchanged(Object.keys(changes).length === 0)
      if (Object.keys(changes).length === 0) return
      const input = { user_id: user.user_id, ...changes }
      if (changes.role) setConfirming(input)
      else send(input)
    },
    () => {
      update.reset()
      setUnchanged(false)
    },
  )
  const flagSelect = (name: "atleta" | "active", label: string) => (
    <SelectField id={`edit-${name}`} label={label} error={err(name)} {...form.register(name)}>
      <option value="true">Sim</option>
      <option value="false">Não</option>
    </SelectField>
  )

  if (confirming?.role) {
    return (
      <FormDialog busy={false} onClose={() => setConfirming(null)}>
        <DialogTitle>Mudar o papel para {ROLE_LABELS[confirming.role]}?</DialogTitle>
        <DialogDescription>
          O papel define o que a pessoa pode fazer no sistema. Usuário: {user.name} (matrícula {user.matricula})
        </DialogDescription>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setConfirming(null)}>
            Voltar
          </Button>
          <Button
            onClick={() => {
              send(confirming)
              setConfirming(null)
            }}
          >
            Mudar papel
          </Button>
        </DialogFooter>
      </FormDialog>
    )
  }

  return (
    <FormDialog busy={update.isPending} onClose={onClose}>
      <DialogTitle>Editar {user.name}</DialogTitle>
      <DialogDescription>Matrícula {user.matricula}</DialogDescription>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <fieldset disabled={update.isPending} className="space-y-4">
          <TextField id="edit-name" label="Nome" error={err("name")} {...form.register("name")} />
          <TextField id="edit-email" label="E-mail" type="email" error={err("email")} {...form.register("email")} />
          <SelectField id="edit-role" label="Papel" error={err("role")} {...form.register("role")}>
            {USER_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </SelectField>
          <div className="grid gap-4 sm:grid-cols-2">
            {flagSelect("atleta", "Atleta")}
            {flagSelect("active", "Ativo")}
          </div>
        </fieldset>
        {unchanged && <InlineError>Altere ao menos um campo.</InlineError>}
        {update.isError && <InlineError>{parseUserError(update.error).message}</InlineError>}
        <Actions busy={update.isPending} label="Salvar alterações" busyLabel="Salvando…" onCancel={onClose} />
      </form>
    </FormDialog>
  )
}

export function UserAdminView() {
  // `"new"` abre o cadastro; um usuário, a edição dele.
  const [open, setOpen] = useState<User | "new" | null>(null)
  const [notice, setNotice] = useState("")
  const opener = useRef<HTMLElement | null>(null)
  const show = (target: User | "new") => {
    opener.current = document.activeElement as HTMLElement | null
    setNotice("")
    setOpen(target)
  }
  const close = () => {
    setOpen(null)
    // Depois de o diálogo sair, para a armadilha de foco não puxá-lo de volta.
    setTimeout(() => opener.current?.focus())
  }
  const done = (message: string) => {
    setNotice(message)
    close()
  }

  return (
    <Page
      title="Usuários"
      subtitle="Quem usa o sistema. Crie monitores e admins e ajuste o papel e a situação de cada pessoa."
      actions={
        <Button type="button" className="h-12 px-6.5 text-base" onClick={() => show("new")}>
          <Plus aria-hidden />
          Novo usuário
        </Button>
      }
    >
      {/* A região existe antes do texto, para o leitor de tela anunciá-lo. */}
      <div role="status" className="empty:hidden">
        {notice && (
          <Alert role="presentation">
            <AlertTitle>{notice}</AlertTitle>
          </Alert>
        )}
      </div>
      <UserList onEdit={show} />
      {open === "new" && <CreateUserDialog onClose={close} onDone={done} />}
      {open && open !== "new" && <EditUserDialog user={open} onClose={close} onDone={done} />}
    </Page>
  )
}
