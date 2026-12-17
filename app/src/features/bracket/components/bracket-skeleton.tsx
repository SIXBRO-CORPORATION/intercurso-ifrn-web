import { Skeleton } from "@/shared/components/ui/skeleton"

const NAMES = ["w-2/5", "w-1/3", "w-1/2"]

/** Grupos em carregamento, com o mesmo desenho da tabela. */
export function GroupsSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="grid gap-5 lg:grid-cols-2">
        {[0, 1, 2, 3].map((group) => (
          <div key={group} className="flex flex-col gap-1.5 rounded-xl bg-card p-5">
            <Skeleton className="mx-2 mb-2 h-4 w-22" />
            {NAMES.map((width) => (
              <div key={width} className="flex items-center gap-3 px-2 py-2.5">
                <Skeleton className="size-7 rounded-full" />
                <Skeleton className={`h-3 ${width}`} />
                <span className="ml-auto flex gap-4.5">
                  {[0, 1, 2].map((i) => <Skeleton key={i} className="h-3 w-4.5" />)}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Grupos ainda sem sorteio: moldura tracejada no lugar das equipes. */
export function GroupsPlaceholder() {
  return (
    <div aria-hidden className="grid grid-cols-2 gap-4">
      {["A", "B", "C", "D"].map((letter) => (
        <div key={letter} className="flex flex-col gap-1.5 rounded-xl border border-dashed border-border-strong p-5">
          <span className="px-2 pb-1.5 text-lg font-extrabold text-faint">Grupo {letter}</span>
          {NAMES.map((width) => (
            <span key={width} className="flex items-center gap-3 px-2 py-2.5">
              <span className="size-7 shrink-0 rounded-full border border-dashed border-border-strong" />
              <span className={`h-3 rounded-full bg-muted ${width}`} />
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
