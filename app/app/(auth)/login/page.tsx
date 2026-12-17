import type { Metadata } from "next"
import { Medal, ShieldCheck, Users } from "lucide-react"
import { LoginButton } from "@/features/auth/components/login-button"
import { LoginErrorDialog } from "@/features/auth/components/login-error-dialog"
import { GENERIC_LOGIN_ERROR, LOGIN_ERROR_MESSAGES } from "@/features/auth/constants"
import { AppShell } from "@/features/shell/components/app-shell"
import { Page } from "@/shared/components/page"

export const metadata: Metadata = { title: "Entrar | Intercurso IFRN" }

const BENEFITS = [
    { icon: Users, title: "Montar sua equipe", text: "Você vira o responsável e chama o time." },
    { icon: ShieldCheck, title: "Acompanhar suas equipes", text: "Integrantes e situação da inscrição." },
    { icon: Medal, title: "Ver os times de cada modalidade", text: "Quem já foi aprovado para jogar." },
]

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const { erro } = await searchParams
    const message = typeof erro === "string" ? (LOGIN_ERROR_MESSAGES[erro] ?? GENERIC_LOGIN_ERROR) : null

    return (
        <AppShell>
            <Page title="Você">
                <section className="flex flex-col gap-7 rounded-2xl bg-card p-6 md:p-10">
                    <div className="flex max-w-155 flex-col gap-2">
                        <h2 className="text-[1.75rem] leading-8.5 font-extrabold">Você já vê todos os jogos sem conta.</h2>
                        <p className="text-[1.0625rem] leading-6 text-muted-foreground">Entrando com o SUAP, você também pode:</p>
                    </div>
                    <ul className="grid gap-4 md:grid-cols-3">
                        {BENEFITS.map(({ icon: Icon, title, text }) => (
                            <li key={title} className="flex flex-col gap-3.5 rounded-xl bg-muted p-6">
                                <span className="grid size-12 place-items-center rounded-[0.875rem] bg-live-soft text-live">
                                    <Icon className="size-6" aria-hidden />
                                </span>
                                <span className="type-h3">{title}</span>
                                <span className="type-small text-muted-foreground">{text}</span>
                            </li>
                        ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-4">
                        <LoginButton />
                        <p className="type-small text-faint">Matrícula e senha ficam no SUAP. O Intercurso nunca vê.</p>
                    </div>
                </section>
                {message && <LoginErrorDialog message={message} />}
            </Page>
        </AppShell>
    )
}
