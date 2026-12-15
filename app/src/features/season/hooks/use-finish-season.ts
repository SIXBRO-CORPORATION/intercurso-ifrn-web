"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { finishSeason } from "../repositories/season-repository"

export function useFinishSeason(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (confirmationName: string) => finishSeason(id, confirmationName),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["season"] }),
  })
}
