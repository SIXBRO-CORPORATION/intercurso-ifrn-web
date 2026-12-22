import Link from "next/link"
import { ViewIcon } from "../constants/icons"
import { setViewMode, viewHome } from "../hooks/use-view-mode"

/** Aviso do admin que está vendo como aluno. */
export function StudentViewBanner({ userId }: { userId: string }) {
  return (
    <div className="mx-auto w-full max-w-[76rem] px-5 pt-7 rail:px-7 rail:pt-8 side:-mb-2 side:px-12 side:pt-10">
      <div role="status" className="flex flex-wrap items-center gap-3.5 rounded-[1.125rem] bg-sand px-5 py-3.5 text-primary-foreground">
        <ViewIcon className="size-5 shrink-0" aria-hidden />
        <span className="type-body min-w-60 flex-1 font-bold">Você está vendo como aluno. Botões de gestão ficam escondidos; suas permissões continuam as mesmas.</span>
        <Link
          href={viewHome("admin")}
          onClick={() => setViewMode("admin", userId)}
          className="inline-flex h-9.5 items-center rounded-full bg-background px-4 text-sm font-extrabold whitespace-nowrap text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          Voltar para Admin
        </Link>
      </div>
    </div>
  )
}
