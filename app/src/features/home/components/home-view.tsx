"use client"

import { useEffect, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, LogIn, type LucideIcon } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import logo from "@/assets/logo-intercurso_branca.png"
import { AuthStatusScreen } from "@/features/auth/components/auth-status-screen"
import { LoginButton } from "@/features/auth/components/login-button"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { useActiveSeason } from "@/features/season"
import { useViewMode, viewHome } from "@/features/shell"
import { Button } from "@/shared/components/ui/button"
import { HomeNow } from "./home-now"

const cardButton = "h-14 w-full text-base"

function Option({ icon: Icon, title, text, note, children }: { icon: LucideIcon; title: string; text: string; note: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-1 flex-col gap-4 rounded-[1.625rem] bg-card p-7">
      <span className="grid size-13 place-items-center rounded-lg bg-muted">
        <Icon className="size-6.5" aria-hidden />
      </span>
      <h2 className="type-title">{title}</h2>
      <p className="type-body flex-1 leading-5.5 text-muted-foreground">{text}</p>
      {children}
      <span className="type-small leading-4.5 text-faint">{note}</span>
    </section>
  )
}

/** Porta de entrada: entrar com SUAP ou ver como visitante. Quem já entrou vai para a tela da própria visão. */
export function HomeView() {
  const router = useRouter()
  const { status, user } = useAuth()
  const mode = useViewMode(user?.userId, user?.role)
  const season = useActiveSeason()

  useEffect(() => {
    if (status === "authenticated") router.replace(viewHome(mode))
  }, [status, mode, router])

  if (status !== "anonymous") return <AuthStatusScreen title="Abrindo o Intercurso" message="Só um instante." />

  return (
    <main className="flex min-h-svh flex-1 items-center px-5 py-10 rail:px-7 side:px-18 side:py-16">
      <div className="mx-auto flex w-full max-w-320 flex-col gap-16 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-10">
          <div className="flex items-center gap-4">
            <Image src={logo} alt="Jogos Intercurso" width={44} height={76} priority className="h-19 w-11 object-contain" />
            <span className="flex flex-col gap-0.5">
              <span className="text-xl font-extrabold">{season.data?.name ?? "Intercurso"}</span>
              <span className="text-sm text-muted-foreground">IFRN Campus Pau dos Ferros</span>
            </span>
          </div>
          <div className="flex flex-col gap-3.5">
            <h1 className="text-[2.5rem] leading-11 font-extrabold tracking-[-0.03em] md:text-[3.5rem] md:leading-15">
              Os jogos do campus,
              <br />
              ao vivo.
            </h1>
            <p className="max-w-130 text-lg leading-6.5 text-muted-foreground">Placar, chaves e a sua equipe num lugar só. Como você quer entrar?</p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Option
              icon={LogIn}
              title="Entrar com SUAP"
              text="Para atletas, monitores e organização. Use a mesma matrícula e senha do SUAP."
              note="O login acontece no próprio SUAP. O Intercurso nunca vê sua senha."
            >
              <LoginButton className={cardButton} />
            </Option>
            <Option
              icon={Eye}
              title="Ver como visitante"
              text="Placar ao vivo, jogos, tabela e modalidades, sem conta. Dá para entrar depois, quando quiser."
              note="Os jogos que você seguir ficam guardados neste navegador."
            >
              <Button asChild variant="secondary" className={cardButton}>
                <Link href={href("studentHome")}>Ver como visitante</Link>
              </Button>
            </Option>
          </div>
        </div>
        <HomeNow />
      </div>
    </main>
  )
}
