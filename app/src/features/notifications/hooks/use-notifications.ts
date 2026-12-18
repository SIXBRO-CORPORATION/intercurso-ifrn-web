"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  getPreferences,
  listActivity,
  listFollows,
  removeFollow,
  saveFollow,
  savePreferences,
} from "../repositories/notification-repository"

export const useFollows = (enabled = true) =>
  useQuery({ queryKey: ["messaging", "follows"], queryFn: ({ signal }) => listFollows(signal), enabled })

export const usePreferences = () => useQuery({ queryKey: ["messaging", "preferences"], queryFn: ({ signal }) => getPreferences(signal) })

export const useActivity = () => useQuery({ queryKey: ["messaging", "activity"], queryFn: ({ signal }) => listActivity(signal) })

function useMessagingChange<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn, onSettled: () => queryClient.invalidateQueries({ queryKey: ["messaging"] }) })
}

export const useSaveFollow = () => useMessagingChange(saveFollow)
export const useRemoveFollow = () => useMessagingChange(removeFollow)
export const useSavePreferences = () => useMessagingChange(savePreferences)
