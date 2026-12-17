"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createUser, updateUser } from "../repositories/user-repository"
import type { CreateUserInput, UpdateUserInput } from "../schemas/user-schema"

function useUserMutation<T>(mutationFn: (input: T) => ReturnType<typeof createUser>) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }) })
}

export const useCreateUser = () => useUserMutation<CreateUserInput>(createUser)

export const useUpdateUser = () => useUserMutation<UpdateUserInput>(updateUser)
