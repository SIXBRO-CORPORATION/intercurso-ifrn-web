"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  closeSeasonRegistration,
  type EditSeasonDatesInput,
  editSeasonDates,
  reopenSeasonRegistration,
} from "../repositories/season-repository"

// Datas, status e estatísticas aparecem na lista, na temporada ativa e no detalhe: invalida tudo sob ["season"].
function useSeasonMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["season"] }) })
}

export const useEditSeasonDates = (id: string) => useSeasonMutation((input: EditSeasonDatesInput) => editSeasonDates(id, input))
export const useCloseRegistration = (id: string) => useSeasonMutation(() => closeSeasonRegistration(id))
export const useReopenRegistration = (id: string) => useSeasonMutation((registrationEndDate: string) => reopenSeasonRegistration(id, registrationEndDate))
