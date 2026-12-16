"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createBracket, getBracket, listBracketMatches, listBrackets, previewBracket } from "../repositories/bracket-repository"
import type { BracketFormat } from "../schemas/bracket-schema"

export function useBrackets(seasonId: string | undefined) {
  return useQuery({
    queryKey: ["brackets", "season", seasonId],
    queryFn: ({ signal }) => listBrackets(seasonId!, signal),
    enabled: !!seasonId,
  })
}

export function useBracket(id: string | undefined) {
  return useQuery({
    queryKey: ["brackets", id],
    queryFn: ({ signal }) => getBracket(id!, signal),
    enabled: !!id,
  })
}

export function useBracketMatches(id: string | undefined) {
  return useQuery({
    queryKey: ["brackets", id, "matches"],
    queryFn: ({ signal }) => listBracketMatches(id!, signal),
    enabled: !!id,
  })
}

export function useBracketPreview(modalityId: string | undefined, format: BracketFormat | undefined) {
  return useQuery({
    queryKey: ["brackets", "preview", modalityId, format],
    queryFn: ({ signal }) => previewBracket({ modalityId: modalityId!, format: format! }, signal),
    enabled: !!modalityId && !!format,
    retry: false, // erro de regra de negócio (400) não muda ao repetir
  })
}

export function useCreateBracket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createBracket,
    // A primeira criação move a temporada para "em andamento" e gera partidas.
    onSuccess: () =>
      Promise.all(["brackets", "season", "matches"].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  })
}
