"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createModality, setModalityActive } from "../repositories/modality-repository"

export function useCreateModality() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createModality,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["modalities"] }),
  })
}

export function useSetModalityActive() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setModalityActive(id, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["modalities"] }),
  })
}
