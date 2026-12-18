"use client"

import Link from "next/link"
import { href } from "@/core/routes/route-registry"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { useActivity, useFollows, usePreferences } from "../hooks/use-notifications"
import type { Activity } from "../schemas/notification-schema"
import { activityGroups, duringClass } from "../utils/activity"

const WHEN = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
const ROW = "flex min-h-14 flex-col justify-center rounded-lg bg-card px-4 py-3"

function Row({ item }: { item: Activity }) {
  const content = (
    <>
      <span className="font-semibold">{item.title}</span>
      {item.at && <span className="type-small text-muted-foreground">{WHEN.format(new Date(item.at))}</span>}
    </>
  )
  const to = item.match_id ? href("match", { id: item.match_id }) : item.team_id ? href("myTeams") : null
  return to ? (
    <Link href={to} className={`${ROW} outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring`}>
      {content}
    </Link>
  ) : (
    <div className={ROW}>{content}</div>
  )
}

export function ActivityView() {
  const activity = useActivity()
  const follows = useFollows()
  const preferences = usePreferences()
  const settings = (
    <Button asChild variant="secondary">
      <Link href={href("notificationSettings")}>Ajustar avisos</Link>
    </Button>
  )
  const frame = (children: React.ReactNode) => (
    <Page title="Atividade" actions={settings}>
      {children}
    </Page>
  )

  if (activity.isPending) return frame(<ListSkeleton label="Carregando atividade…" />)
  if (activity.isError) return frame(<ErrorState title="Não foi possível carregar a atividade." onRetry={() => activity.refetch()} />)

  if (!activity.data.length) {
    return frame(
      <div className="flex flex-col items-center gap-4">
        <EmptyState title="Nada por aqui ainda." description={follows.data?.length ? "Avisamos aqui quando algo acontecer." : "Siga um jogo ou uma equipe na tela da partida."} />
        <Button asChild>
          <Link href={href("matches")}>Ver jogos</Link>
        </Button>
      </div>,
    )
  }

  const muted = preferences.data?.quiet_during_class ? activity.data.filter((item) => duringClass(item.at, new Date())).length : 0

  return frame(
    <div className="flex max-w-180 flex-col gap-8">
      {muted > 0 && (
        <p className="rounded-lg bg-muted p-4 font-semibold">
          {muted} {muted === 1 ? "acontecimento chegou" : "acontecimentos chegaram"} durante as aulas.
        </p>
      )}
      {activityGroups(activity.data, new Date()).map(({ title, items }) => (
        <section key={title} aria-label={title} className="flex flex-col gap-2">
          <h2 className="type-overline text-muted-foreground">{title}</h2>
          <ul className="flex flex-col gap-2">
            {items.map((item, index) => (
              <li key={`${item.type}-${item.match_id ?? item.team_id}-${index}`}>
                <Row item={item} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>,
  )
}
