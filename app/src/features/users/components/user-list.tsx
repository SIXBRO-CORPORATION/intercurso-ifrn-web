"use client"

import { useState, type FormEvent } from "react"
import { useIsMutating } from "@tanstack/react-query"
import { cn } from "@/lib/utils"
import { formFieldClass, formLabelClass } from "@/shared/components/form-field"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { ROLE_LABELS, USERS_PAGE_SIZE } from "../constants"
import { UPDATE_USER_KEY } from "../hooks/use-user-mutations"
import { useUsers } from "../hooks/use-users"
import { USER_ROLES, type User, type UserFilters } from "../schemas/user-schema"
import { parseUserError } from "../utils/user-error"

const headClass = "px-4 pb-3 text-left text-[0.6875rem] font-extrabold tracking-[0.1em] text-faint uppercase"
const cellClass = "border-t border-border p-4 align-middle text-sm text-text-secondary"
const NO_FILTERS: UserFilters = { q: "", role: "", active: "", atleta: "", page: 1 }

function Filter({ name, label, children }: { name: string; label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-[1_1_9rem] flex-col gap-2">
      <span className={formLabelClass}>{label}</span>
      <select name={name} className={formFieldClass}>
        <option value="">Todos</option>
        {children}
      </select>
    </label>
  )
}

export function UserList({ onEdit }: { onEdit: (user: User) => void }) {
  const [filters, setFilters] = useState(NO_FILTERS)
  const users = useUsers(filters)
  // Trocar de usuário no meio de uma gravação descartaria o resultado dela.
  const saving = useIsMutating({ mutationKey: UPDATE_USER_KEY }) > 0

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Omit<UserFilters, "page">
    setFilters({ ...values, page: 1 })
  }

  const goTo = (page: number) => setFilters((current) => ({ ...current, page }))
  const pages = Math.max(1, Math.ceil((users.data?.total ?? 0) / USERS_PAGE_SIZE))

  // Uma edição pode tirar do filtro o único item da última página.
  if (users.data && !users.isPlaceholderData && filters.page > pages) goTo(pages)

  return (
    <section aria-label="Usuários cadastrados" className="flex flex-col gap-4">
      <form role="search" onSubmit={search} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-[3_1_16rem] flex-col gap-2">
          <span className={formLabelClass}>Buscar</span>
          <input type="search" name="q" maxLength={255} placeholder="Nome, e-mail ou matrícula" className={formFieldClass} />
        </label>
        <Filter name="role" label="Papel">
          {USER_ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </Filter>
        <Filter name="active" label="Situação">
          <option value="true">Ativos</option>
          <option value="false">Inativos</option>
        </Filter>
        <Filter name="atleta" label="Atleta">
          <option value="true">Sim</option>
          <option value="false">Não</option>
        </Filter>
        <Button type="submit" className="h-13">
          Buscar
        </Button>
      </form>

      {users.isPending ? (
        <ListSkeleton label="Carregando usuários…" />
      ) : users.isError ? (
        <ErrorState title="Não foi possível carregar os usuários." description={parseUserError(users.error).message} onRetry={() => users.refetch()} />
      ) : (
        <>
          <p role="status" className="type-small text-muted-foreground">
            {users.data.total} {users.data.total === 1 ? "usuário" : "usuários"}
          </p>
          {users.data.items.length === 0 ? (
            <EmptyState title="Nenhum usuário encontrado." description="Ajuste a busca ou os filtros." />
          ) : (
            <div className={cn("overflow-x-auto rounded-2xl bg-card px-2 pt-5 pb-2", users.isPlaceholderData && "opacity-55")}>
              <table className="w-full border-separate border-spacing-0">
                <caption className="sr-only">Usuários cadastrados</caption>
                <thead>
                  <tr>
                    {["Usuário", "Matrícula", "Papel", "Situação"].map((title) => (
                      <th key={title} scope="col" className={headClass}>
                        {title}
                      </th>
                    ))}
                    <th scope="col" className={headClass}>
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.data.items.map((user) => (
                    <tr key={user.user_id}>
                      <th scope="row" className={cn(cellClass, "text-left")}>
                        <span className="block text-[0.9375rem] font-extrabold text-foreground">{user.name}</span>
                        {user.email && <span className="block text-xs font-semibold text-faint">{user.email}</span>}
                      </th>
                      <td className={cn(cellClass, "tabular-nums")}>{user.matricula}</td>
                      <td className={cellClass}>{ROLE_LABELS[user.role]}</td>
                      <td className={cellClass}>
                        <span className="flex flex-wrap gap-1.5">
                          <Badge variant={user.active ? "success" : "neutral"}>{user.active ? "Ativo" : "Inativo"}</Badge>
                          {user.atleta && <Badge variant="neutral">Atleta</Badge>}
                        </span>
                      </td>
                      <td className={cn(cellClass, "text-right")}>
                        <Button type="button" variant="secondary" className="h-9 px-3.5 text-sm" aria-label={`Editar ${user.name}`} disabled={saving} onClick={() => onEdit(user)}>
                          Editar
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {(pages > 1 || filters.page > 1) && (
            <nav aria-label="Páginas" className="flex items-center justify-end gap-3">
              <Button type="button" variant="secondary" disabled={filters.page <= 1} onClick={() => goTo(filters.page - 1)}>
                Anterior
              </Button>
              <span className="type-small text-muted-foreground">
                Página {filters.page} de {pages}
              </span>
              <Button type="button" variant="secondary" disabled={filters.page >= pages || users.isPlaceholderData} onClick={() => goTo(filters.page + 1)}>
                Próxima
              </Button>
            </nav>
          )}
        </>
      )}
    </section>
  )
}
