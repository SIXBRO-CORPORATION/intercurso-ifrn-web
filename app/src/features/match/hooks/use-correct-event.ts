"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { deleteEvent } from "../repositories/match-repository"

export function useCorrectEvent(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (eventId: string) => deleteEvent(id, eventId),
    onSuccess: (match) => queryClient.setQueryData(["match", id], match),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["match", id] }),
  })
}
