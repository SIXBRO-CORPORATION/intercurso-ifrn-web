"use client"

import Link from "next/link"
import { useState } from "react"
import { href } from "@/core/routes/route-registry"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { ShareDialog } from "@/features/share"
import { BackLink, Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/components/ui/dialog"
import { useBadges } from "../hooks/use-retrospective"
import type { BadgeKey } from "../schemas/retrospective-schema"
import { BADGE_HINTS, badgeName } from "../utils/chapters"

export function BadgesView() {
  const { user } = useAuth()
  const badges = useBadges()
  const [selected, setSelected] = useState<{ key: BadgeKey; years: number[]; posting?: boolean } | null>(null)
  const gender = user?.gender ?? null
  const frame = (children: React.ReactNode) => (
    <Page title="Conquistas">
      <div className="flex max-w-180 flex-col gap-6">
        <div>
          <BackLink href={href("profile")} label="Você" />
        </div>
        {children}
      </div>
    </Page>
  )

  if (badges.isPending) return frame(<ListSkeleton label="Carregando conquistas…" />)
  if (badges.isError) return frame(<ErrorState title="Não foi possível carregar suas conquistas." onRetry={() => badges.refetch()} />)

  const { earned, progress } = badges.data
  if (!earned.length && !progress.length) {
    return frame(
      <div className="flex flex-col items-center gap-4">
        <EmptyState title="Nenhum selo ainda." description="Os selos aparecem quando uma temporada é encerrada." />
        <Button asChild>
          <Link href={href("matches")}>Ver jogos</Link>
        </Button>
      </div>,
    )
  }

  return frame(
    <>
      {earned.length > 0 && (
        <section aria-label="Conquistadas" className="space-y-3">
          <h2 className="type-h2">Conquistadas</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {earned.map((badge) => (
              <li key={badge.key}>
                <button type="button" onClick={() => setSelected(badge)} className="flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-xl bg-card p-4 text-center outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
                  <span className="font-extrabold">{badgeName(badge.key, gender)}</span>
                  {badge.years.length > 1 && <span className="type-small text-live">×{badge.years.length}</span>}
                  <span className="type-small text-muted-foreground">{badge.years.join(" e ")}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {progress.length > 0 && (
        <section aria-label="Em andamento" className="space-y-3">
          <h2 className="type-h2">Em andamento</h2>
          <ul className="space-y-3">
            {progress.map((badge) => (
              <li key={badge.key}>
                <Card className="space-y-2 p-4">
                  <p className="flex justify-between gap-3 font-bold">
                    <span>{badgeName(badge.key, gender)}</span>
                    <span>{badge.current} de {badge.target}</span>
                  </p>
                  <progress className="h-2 w-full accent-live" value={badge.current} max={badge.target} aria-label={badgeName(badge.key, gender)} />
                  <p className="type-small text-muted-foreground">{BADGE_HINTS[badge.key]} {badge.target - badge.current === 1 ? "Falta" : "Faltam"} {badge.target - badge.current}.</p>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
      {selected && !selected.posting && (
        <Dialog open onOpenChange={(open) => !open && setSelected(null)}>
          <DialogContent>
            <DialogTitle>{badgeName(selected.key, gender)}</DialogTitle>
            <DialogDescription>{BADGE_HINTS[selected.key]}</DialogDescription>
            <p className="text-center font-semibold">{selected.years.join(" e ")}</p>
            <Button onClick={() => setSelected({ ...selected, posting: true })}>Postar</Button>
          </DialogContent>
        </Dialog>
      )}
      {selected?.posting && (
        <ShareDialog
          art={{ tone: selected.key === "GOAT" ? "black" : "green", tag: selected.years.join(" e "), title: badgeName(selected.key, gender), subtitle: user?.name, footer: BADGE_HINTS[selected.key] }}
          link={href("retrospective")}
          filename="selo"
          onClose={() => setSelected(null)}
        />
      )}
    </>,
  )
}
