import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/shared/components/ui/button"

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild variant="secondary" className="gap-1.5 pr-4.5 pl-3">
      <Link href={href}>
        <ChevronLeft className="size-5" aria-hidden />
        {label}
      </Link>
    </Button>
  )
}

/** Margens e largura padrão do conteúdo. */
export const pageClass = "mx-auto flex w-full max-w-[76rem] flex-col gap-8 px-5 pt-7 pb-10 rail:px-7 rail:pt-8 rail:pb-12 side:px-12 side:pt-10 side:pb-16"

type Props = {
  title: string
  subtitle?: ReactNode
  back?: { href: string; label: string }
  /** Botões à direita do título. */
  actions?: ReactNode
  className?: string
  children: ReactNode
}

/** Moldura de tela: título, subtítulo, voltar e ações. */
export function Page({ title, subtitle, back, actions, className, children }: Props) {
  return (
    <div className={cn(pageClass, className)}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          {back && <BackLink {...back} />}
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="type-h1">{title}</h1>
            {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {actions}
      </header>
      {children}
    </div>
  )
}
