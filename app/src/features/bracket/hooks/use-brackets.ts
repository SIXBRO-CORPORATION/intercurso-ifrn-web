"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { createBracket, getBracket, listBracketMatches, listBrackets, previewBracket, deleteBracketMatch, drawKnockoutStage, resortBracket, updateBracketMatch } from "../repositories/bracket-repository"
import type { BracketFormat } from "../schemas/bracket-schema"
import { bracketHref } from "../utils/bracket-href"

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
  const router = useRouter()
  return useMutation({
    mutationFn: createBracket,
    onSuccess: async (bracket) => {
      // A primeira criação move a temporada para "em andamento" e gera partidas.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["brackets"], predicate: (query) => query.queryKey[1] !== "preview" }),
        // Só marca como velho: refazer agora voltaria 400 ("já existe um chaveamento").
        queryClient.invalidateQueries({ queryKey: ["brackets", "preview"], refetchType: "none" }),
        queryClient.invalidateQueries({ queryKey: ["season"] }),
        queryClient.invalidateQueries({ queryKey: ["matches"] }),
      ])
      router.push(bracketHref(bracket.bracket_id))
    },
  })
}

// Invalida também no erro: a recusa costuma significar que os dados na tela estão velhos.
function useBracketChange<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["brackets"], predicate: (query) => query.queryKey[1] !== "preview" }),
        queryClient.invalidateQueries({ queryKey: ["matches"] }),
        queryClient.invalidateQueries({ queryKey: ["match"] }),
      ]),
  })
}

export const useResortBracket = () => useBracketChange(resortBracket)
export const useDrawKnockoutStage = () => useBracketChange(drawKnockoutStage)
export const useUpdateBracketMatch = () => useBracketChange(updateBracketMatch)
export const useDeleteBracketMatch = () => useBracketChange(deleteBracketMatch)
