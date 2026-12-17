import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/shared/components/ui/button"

/** Voltar: leva a outra rota (`href`) ou fecha um modo da própria tela (`onClick`). */
export type BackProps = { label: string; href?: string; onClick?: () => void }

const BACK_CLASS = "gap-1.5 pr-4.5 pl-3"

export function BackLink({ href, onClick, label }: BackProps) {
  const content = (
    <>
      <ChevronLeft className="size-5" aria-hidden />
      {label}
    </>
  )
  if (onClick || !href) {
    return (
      <Button type="button" variant="secondary" className={BACK_CLASS} onClick={onClick}>
        {content}
      </Button>
    )
  }
  return (
    <Button asChild variant="secondary" className={BACK_CLASS}>
      <Link href={href}>{content}</Link>
    </Button>
  )
}

/** Margens e largura padrão do conteúdo. */
export const pageClass = "mx-auto flex w-full max-w-[76rem] flex-col gap-8 px-5 pt-7 pb-10 rail:px-7 rail:pt-8 rail:pb-12 side:px-12 side:pt-10 side:pb-16"

type Props = {
  title: string
  /** Selo ao lado do título (status). */
  badge?: ReactNode
  subtitle?: ReactNode
  back?: BackProps
  /** Voltar acima do título, como nas telas do monitor; o padrão é ao lado. */
  backAbove?: boolean
  /** Botões à direita do título. */
  actions?: ReactNode
  className?: string
  children: ReactNode
}

/** Moldura de tela: título, subtítulo, voltar e ações. */
export function Page({ title, badge, subtitle, back, backAbove, actions, className, children }: Props) {
  const heading = (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 flex-wrap items-center gap-3.5">
        <h1 className="type-h1">{title}</h1>
        {badge}
      </div>
      {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
    </div>
  )
  return (
    <div className={cn(pageClass, className)}>
      {backAbove ? (
        <header className="flex flex-col items-start gap-4">
          {back && <BackLink {...back} />}
          <div className="flex w-full flex-wrap items-end justify-between gap-4">
            {heading}
            {actions}
          </div>
        </header>
      ) : (
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            {back && <BackLink {...back} />}
            {heading}
          </div>
          {actions}
        </header>
      )}
      {children}
    </div>
  )
}
