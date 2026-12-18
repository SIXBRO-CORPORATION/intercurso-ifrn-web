"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { listUsers } from "../repositories/user-repository"
import type { UserFilters } from "../schemas/user-schema"

export function useUsers(filters: UserFilters) {
  // Mantém a página anterior na tela enquanto a próxima carrega.
  return useQuery({ queryKey: ["users", filters], queryFn: ({ signal }) => listUsers(filters, signal), placeholderData: keepPreviousData })
}
