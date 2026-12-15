"use client"

import { useQuery } from "@tanstack/react-query"
import { getBracket, listBracketMatches, listBrackets } from "../repositories/bracket-repository"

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
