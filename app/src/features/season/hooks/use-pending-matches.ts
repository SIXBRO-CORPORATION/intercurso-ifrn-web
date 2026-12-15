"use client"

import { useQuery } from "@tanstack/react-query"
import { countPendingMatches } from "../repositories/season-repository"

export function usePendingMatches(seasonId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["season", "pending-matches", seasonId],
    queryFn: ({ signal }) => countPendingMatches(seasonId, signal),
    enabled,
    refetchOnMount: "always",
  })
}
