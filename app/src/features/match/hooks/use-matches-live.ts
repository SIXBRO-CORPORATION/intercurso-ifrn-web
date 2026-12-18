"use client"

import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { z } from "zod"
import type { RealtimeStatus } from "@/core/realtime/types"
import { connectRealtime } from "@/infrastructure/realtime/realtime-client"
import { MATCH_EVENT_NAMES } from "../constants"

// Espalha as consultas: todos os aparelhos recebem o evento no mesmo instante.
const refreshDelay = () => 500 + Math.random() * 2500
const STALE_AFTER_MS = 40_000

export function useMatchesLive(seasonId: string) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<RealtimeStatus>("connecting")

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const refresh = () => {
      if (timer) return
      timer = setTimeout(() => {
        timer = undefined
        void queryClient.invalidateQueries({ queryKey: ["matches"] })
      }, refreshDelay())
    }

    const disconnect = connectRealtime({
      channel: { type: "season", id: seasonId },
      schema: z.unknown(),
      eventNames: MATCH_EVENT_NAMES,
      staleAfterMs: STALE_AFTER_MS,
      onEvent: refresh,
      onReconnect: refresh,
      onStatus: setStatus,
    })

    return () => {
      clearTimeout(timer)
      disconnect()
    }
  }, [seasonId, queryClient])

  return status
}
