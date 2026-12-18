"use client"

import Link from "next/link"
import { href } from "@/core/routes/route-registry"
import { Button } from "@/shared/components/ui/button"
import { useCampus } from "../hooks/use-retrospective"

/** Destaque nos Jogos quando a temporada acaba. Sem dados, não ocupa espaço. */
export function RetroHighlight() {
  const campus = useCampus()
  if (!campus.data) return null
  return (
    <section aria-label="Retrospectiva" className="flex flex-col gap-3 rounded-2xl border border-live-strong bg-card p-6">
      <p className="type-overline text-live">Retrospectiva</p>
      <h2 className="type-h2">Seu {campus.data.season.year ?? "ano"} chegou.</h2>
      <ul className="type-small space-y-1">
        {campus.data.champions.map((champion) => (
          <li key={champion.modality}>
            {champion.modality}: <strong>{champion.team}</strong>
          </li>
        ))}
      </ul>
      <Button asChild className="self-start">
        <Link href={href("retrospective")}>Ver a minha</Link>
      </Button>
    </section>
  )
}
