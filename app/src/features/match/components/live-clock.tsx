"use client"

import { useEffect, useState } from "react"
import { formatClockWithExtra } from "../utils/match-card"

type Props = {
  seconds: number | null
  running: boolean
  receivedAt: number
  limit?: number | null
  /** Só o minuto corrido ("07'"), como nos cartões do Início. */
  minute?: boolean
}

type ClockProps = { seconds: number; limit: number | null; minute: boolean }

function Ticking({ since, ...clock }: ClockProps & { since: number }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  return <Clock {...clock} seconds={clock.seconds + Math.max(0, Math.floor((now - since) / 1000))} />
}

function Clock({ seconds, limit, minute }: ClockProps) {
  if (minute) return `${String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, "0")}'`
  const { main, extra } = formatClockWithExtra(seconds, limit)
  return (
    <>
      {main}
      {extra && (
        <span className="text-warning">
          <span className="sr-only"> acréscimos </span>
          <span aria-hidden> +</span>
          {extra}
        </span>
      )}
    </>
  )
}

export function LiveClock({ seconds, running, receivedAt, limit = null, minute = false }: Props) {
  const base = seconds ?? 0
  if (!running) return <Clock seconds={base} limit={limit} minute={minute} />
  return <Ticking key={`${base}-${receivedAt}`} seconds={base} since={receivedAt} limit={limit} minute={minute} />
}
