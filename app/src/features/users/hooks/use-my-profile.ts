"use client"

import { useAuth } from "@/features/auth/contexts/auth-context"
import { toProfileFields } from "../utils/profile-fields"

/** Perfil a partir da sessão já carregada: não faz requisição. */
export function useMyProfile() {
  const { status, user } = useAuth()

  if (status === "loading") return { status: "loading" } as const
  if (!user) return { status: "error" } as const
  return { status: "success", user, fields: toProfileFields(user) } as const
}
