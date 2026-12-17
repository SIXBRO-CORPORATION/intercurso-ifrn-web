"use client"

import { useState, type ComponentProps } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { InlineError } from "@/shared/components/request-states"
import { Alert, AlertTitle } from "@/shared/components/ui/alert"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog"
import { fieldClass } from "@/shared/components/ui/field-class"
import { useCreateUser, useUpdateUser } from "../hooks/use-user-mutations"
import {
  createUserFormSchema,
  STAFF_ROLES,
  updateUserFormSchema,
  USER_ROLES,
  type CreateUserFormInput,
  type CreateUserInput,
  type UpdateUserFormInput,
  type UpdateUserInput,
  type UserRole,
} from "../schemas/user-schema"
import { parseUserError } from "../utils/user-error"

const ROLE_LABELS: Record<UserRole, string> = { USER: "Aluno", MONITOR: "Monitor", ADMIN: "Admin" }
const labelClass = "type-small font-semibold text-text-secondary"

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="type-small text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}

function TextField({ id, label, error, ...props }: ComponentProps<"input"> & { id: string; label: string; error?: string }) {
  return (
    <Field id={id} label={label} error={error}>
      <input id={id} className={fieldClass} autoComplete="off" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props} />
    </Field>
  )
}

function SelectField({ id, label, error, ...props }: ComponentProps<"select"> & { id: string; label: string; error?: string }) {
  return (
    <Field id={id} label={label} error={error}>
      <select id={id} className={fieldClass} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props} />
    </Field>
  )
}

function Result({ error, user, verb }: { error: unknown; user?: { user_id: string; name: string }; verb: string }) {
  if (error) return <InlineError>{parseUserError(error).message}</InlineError>
  if (!user) return null
  // Sem listagem (backend#82), o id mostrado aqui é o que permite editar depois.
  return (
    <Alert role="status">
      <AlertTitle>
        Usuário {user.name} {verb}. Id: {user.user_id}
      </AlertTitle>
    </Alert>
  )
}

function CreateUserForm() {
  const create = useCreateUser()
  const form = useForm<CreateUserFormInput, unknown, CreateUserInput>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { name: "", email: "", cpf: "", matricula: "", role: "MONITOR" },
  })
  const server = create.isError ? parseUserError(create.error).fields : {}
  const err = (name: keyof CreateUserFormInput) => form.formState.errors[name]?.message ?? server[name]

  return (
    <Card className="p-4">
      <form
        noValidate
        aria-labelledby="create-user-title"
        className="space-y-4"
        onSubmit={form.handleSubmit(
          (values) => create.mutate(values, { onSuccess: () => form.reset() }),
          // Só o erro: o sucesso guarda o id do último criado.
          () => create.isError && create.reset(),
        )}
      >
        <h2 id="create-user-title" className="type-h3">
          Criar usuário
        </h2>
        <fieldset disabled={create.isPending} className="space-y-4">
          <TextField id="new-name" label="Nome" error={err("name")} {...form.register("name")} />
          <TextField id="new-email" label="E-mail (opcional)" type="email" error={err("email")} {...form.register("email")} />
          <TextField id="new-cpf" label="CPF" inputMode="numeric" error={err("cpf")} {...form.register("cpf")} />
          <TextField id="new-matricula" label="Matrícula" inputMode="numeric" error={err("matricula")} {...form.register("matricula")} />
          <SelectField id="new-role" label="Papel" error={err("role")} {...form.register("role")}>
            {STAFF_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </SelectField>
        </fieldset>
        <Result error={create.error} user={create.data} verb="criado" />
        <div className="flex justify-end">
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? "Criando…" : "Criar usuário"}
          </Button>
        </div>
      </form>
    </Card>
  )
}

function EditUserForm() {
  const update = useUpdateUser()
  const [confirming, setConfirming] = useState<UpdateUserInput | null>(null)
  const form = useForm<UpdateUserFormInput, unknown, UpdateUserInput>({
    resolver: zodResolver(updateUserFormSchema),
    defaultValues: { user_id: "", name: "", email: "", role: "", atleta: "", active: "" },
  })
  const server = update.isError ? parseUserError(update.error).fields : {}
  const err = (name: keyof UpdateUserFormInput) => form.formState.errors[name]?.message ?? server[name]
  // Mantém o id para uma próxima alteração no mesmo usuário.
  const send = (values: UpdateUserInput) =>
    update.mutate(values, { onSuccess: () => form.reset({ user_id: values.user_id, name: "", email: "", role: "", atleta: "", active: "" }) })
  const flagSelect = (name: "atleta" | "active", label: string) => (
    <SelectField id={`edit-${name}`} label={label} error={err(name)} {...form.register(name)}>
      <option value="">Não alterar</option>
      <option value="true">Sim</option>
      <option value="false">Não</option>
    </SelectField>
  )

  return (
    <Card className="p-4">
      <form
        noValidate
        aria-labelledby="edit-user-title"
        className="space-y-4"
        onSubmit={form.handleSubmit(
          (values) => (values.role ? setConfirming(values) : send(values)),
          () => update.reset(),
        )}
      >
        <h2 id="edit-user-title" className="type-h3">
          Editar usuário
        </h2>
        <p className="type-small text-muted-foreground">Preencha só o que for mudar.</p>
        <fieldset disabled={update.isPending} className="space-y-4">
          <TextField id="edit-id" label="Id do usuário" error={err("user_id")} {...form.register("user_id")} />
          <TextField id="edit-name" label="Nome" error={err("name")} {...form.register("name")} />
          <TextField id="edit-email" label="E-mail" type="email" error={err("email")} {...form.register("email")} />
          <SelectField id="edit-role" label="Papel" error={err("role")} {...form.register("role")}>
            <option value="">Não alterar</option>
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
        <Result error={update.error} user={update.data} verb="atualizado" />
        <div className="flex justify-end">
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? "Salvando…" : "Salvar alterações"}
          </Button>
        </div>
      </form>
      {confirming?.role && (
        <Dialog open onOpenChange={(open) => !open && setConfirming(null)}>
          <DialogContent>
            <DialogTitle>Mudar o papel para {ROLE_LABELS[confirming.role]}?</DialogTitle>
            <DialogDescription>O papel define o que a pessoa pode fazer no sistema. Usuário: {confirming.user_id}</DialogDescription>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setConfirming(null)}>
                Cancelar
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
          </DialogContent>
        </Dialog>
      )}
    </Card>
  )
}

export function UserAdminView() {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <CreateUserForm />
      <EditUserForm />
    </div>
  )
}
