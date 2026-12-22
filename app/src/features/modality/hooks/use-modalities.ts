"use client"

import { useQuery } from "@tanstack/react-query"
import { listAllModalities, listModalities } from "../repositories/modality-repository"

export function useModalities(seasonId?: string, enabled = true) {
  return useQuery({
    queryKey: ["modalities", seasonId ?? "all"],
    queryFn: ({ signal }) => listModalities(seasonId, signal),
    enabled,
  })
}

export function useAllModalities() {
  return useQuery({ queryKey: ["modalities", "admin"], queryFn: ({ signal }) => listAllModalities(signal) })
}
