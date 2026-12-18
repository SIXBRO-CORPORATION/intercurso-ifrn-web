"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createUser, updateUser } from "../repositories/user-repository"
import type { CreateUserInput, UpdateUserInput } from "../schemas/user-schema"

export const UPDATE_USER_KEY = ["users", "update"]

function useUserMutation<T>(mutationFn: (input: T) => ReturnType<typeof createUser>, mutationKey?: string[]) {
  const queryClient = useQueryClient()
  return useMutation({ mutationKey, mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }) })
}

export const useCreateUser = () => useUserMutation<CreateUserInput>(createUser)

export const useUpdateUser = () => useUserMutation<UpdateUserInput>(updateUser, UPDATE_USER_KEY)
