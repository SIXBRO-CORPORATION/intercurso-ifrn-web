"use client"

import { useMutation } from "@tanstack/react-query"
import { createUser, updateUser } from "../repositories/user-repository"

// Sem cache para invalidar enquanto não houver listagem (backend#82).
export const useCreateUser = () => useMutation({ mutationFn: createUser })

export const useUpdateUser = () => useMutation({ mutationFn: updateUser })
