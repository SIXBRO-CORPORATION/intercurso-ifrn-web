"use client"

import { useEffect, useState } from "react"
import { formatClockWithExtra } from "../utils/match-card"

type Props = { seconds: number | null; running: boolean; receivedAt: number; limit?: number | null }

function Ticking({ seconds, limit, since }: { seconds: number; limit: number | null; since: number }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  return <Clock seconds={seconds + Math.max(0, Math.floor((now - since) / 1000))} limit={limit} />
}

function Clock({ seconds, limit }: { seconds: number; limit: number | null }) {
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

export function LiveClock({ seconds, running, receivedAt, limit = null }: Props) {
  const base = seconds ?? 0
  if (!running) return <Clock seconds={base} limit={limit} />
  return <Ticking key={`${base}-${receivedAt}`} seconds={base} since={receivedAt} limit={limit} />
}
