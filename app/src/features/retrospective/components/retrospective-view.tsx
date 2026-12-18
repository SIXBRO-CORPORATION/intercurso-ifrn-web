"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { href } from "@/core/routes/route-registry"
import { LoginButton } from "@/features/auth/components/login-button"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { Page } from "@/shared/components/page"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { useCampus, useMine } from "../hooks/use-retrospective"
import { chapters } from "../utils/chapters"
import { StoryPlayer } from "./story-player"

export function RetrospectiveView() {
  const { status, user } = useAuth()
  const signedIn = status === "authenticated"
  const router = useRouter()
  const campus = useCampus()
  const mine = useMine(signedIn)
  const [watching, setWatching] = useState(true)
  const frame = (children: React.ReactNode) => <Page title="Retrospectiva">{children}</Page>

  if (status === "loading" || campus.isPending || (signedIn && mine.isPending)) return frame(<ListSkeleton label="Carregando retrospectiva…" />)
  if (campus.isError || (signedIn && mine.isError)) {
    return frame(<ErrorState title="Não foi possível carregar a retrospectiva." onRetry={() => void Promise.all([campus.refetch(), signedIn ? mine.refetch() : null])} />)
  }
  if (!campus.data) return frame(<EmptyState title="A retrospectiva ainda não chegou." description="Ela aparece quando a temporada for encerrada." />)

  const data = campus.data
  // Sem jogo disputado nem visto não há história para contar: ficam os números do campus.
  const story = mine.data && (mine.data.athlete || mine.data.supporter.watched > 0) ? mine.data : null
  if (signedIn && story && watching) {
    return frame(<StoryPlayer chapters={chapters(data, story, user?.gender ?? null)} onClose={() => setWatching(false)} />)
  }

  const athlete = mine.data?.athlete
  return frame(
    <div className="flex max-w-180 flex-col gap-6">
      <h2 className="type-h2">{data.season.name} em números</h2>
      <dl className="grid grid-cols-3 gap-3 text-center">
        {[
          ["jogos", data.matches],
          ["gols e pontos", data.points],
          ["pessoas no app", data.viewers],
        ].map(([label, value]) => (
          <Card key={label} className="flex flex-col-reverse p-4">
            <dt className="type-small text-muted-foreground">{label}</dt>
            <dd className="type-h1">{value}</dd>
          </Card>
        ))}
      </dl>
      <section className="space-y-2">
        <h3 className="type-h3">Campeãs</h3>
        <ul className="space-y-2">
          {data.champions.map((champion) => (
            <li key={champion.modality} className="rounded-lg bg-card px-4 py-3">
              <span className="type-small text-muted-foreground">{champion.modality}</span>
              <p className="font-bold">{champion.team}</p>
              {champion.score && <p className="type-small">Final, {champion.score} {champion.opponent}</p>}
            </li>
          ))}
        </ul>
      </section>
      {data.courses.length > 0 && (
        <section className="space-y-2">
          <h3 className="type-h3">Cursos que mais torceram</h3>
          <ol className="list-decimal pl-6">
            {data.courses.map((course) => (
              <li key={course.name}>{course.name}, {course.views} jogos vistos</li>
            ))}
          </ol>
        </section>
      )}
      {signedIn ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => (story ? setWatching(true) : router.push(href("matches")))}>{story ? "Rever os capítulos" : "Ver jogos"}</Button>
          {athlete && (
            <Button asChild variant="secondary">
              <Link href={href("teamRetrospective", { id: athlete.team_id })}>A retrospectiva da equipe</Link>
            </Button>
          )}
        </div>
      ) : (
        <Card className="space-y-3 p-5">
          <p className="font-semibold">Agora a sua.</p>
          <p className="text-muted-foreground">Os jogos que você viu sem conta estão guardados neste navegador e entram na sua retrospectiva assim que você entrar.</p>
          <LoginButton />
        </Card>
      )}
    </div>,
  )
}
