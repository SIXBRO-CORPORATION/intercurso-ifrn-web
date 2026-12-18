"use client"

import { useEffect, useState } from "react"
import type { Season } from "../schemas/season-schema"
import { getRegistrationState } from "../utils/registration-state"

const CHECK_INTERVAL_MS = 15_000

export function useRegistrationOpen(season: Season | null | undefined) {
  const [open, setOpen] = useState(() => getRegistrationState(season, new Date()).open)

  useEffect(() => {
    // Roda já ao receber a temporada: sem isso, o valor do primeiro render (sem temporada) valeria até o 1º intervalo.
    const check = () => setOpen(getRegistrationState(season, new Date()).open)
    check()
    const id = setInterval(check, CHECK_INTERVAL_MS)
    return () => clearInterval(id)
  }, [season])

  return open
}
