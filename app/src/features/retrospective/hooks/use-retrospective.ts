"use client"

import { useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { getBadges, getCampus, getMine, getTeamStory } from "../repositories/retrospective-repository"
import { syncMatchViews } from "../utils/match-views"

export const useCampus = () => useQuery({ queryKey: ["retrospective", "campus"], queryFn: ({ signal }) => getCampus(signal) })

export function useMine(enabled: boolean) {
  return useQuery({
    queryKey: ["retrospective", "me"],
    enabled,
    // O que o visitante viu entra antes de contar a história.
    queryFn: async ({ signal }) => {
      await syncMatchViews(null, true)
      return getMine(signal)
    },
  })
}

export const useTeamStory = (teamId: string) => useQuery({ queryKey: ["retrospective", "team", teamId], queryFn: ({ signal }) => getTeamStory(teamId, signal) })

export const useBadges = () => useQuery({ queryKey: ["retrospective", "badges"], queryFn: ({ signal }) => getBadges(signal) })

/** Partida aberta ao vivo conta como vista. */
export function useRecordMatchView(matchId: string, live: boolean) {
  const { status } = useAuth()
  useEffect(() => {
    if (status !== "loading") void syncMatchViews(live ? matchId : null, status === "authenticated")
  }, [status, matchId, live])
}
