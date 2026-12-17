import { Skeleton } from "@/shared/components/ui/skeleton"
import { MatchSummarySkeleton } from "./match-summary"

/** Linhas da lista do dia enquanto as partidas carregam. */
export function MatchRowsSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Carregando jogos…</span>
      <ul aria-hidden className="flex flex-col gap-1">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="grid grid-cols-[4.75rem_1fr] items-center gap-3 p-3">
            <span className="flex flex-col gap-2">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-3 w-14" />
            </span>
            <span className="flex flex-col gap-2.5">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-4 w-1/2" />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MatchListSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div aria-hidden className="flex flex-col gap-6 border-b border-border px-5 pt-7 pb-6 side:px-12 side:pt-10">
        <Skeleton className="h-16 w-56" />
        <div className="flex gap-1">
          {Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-20 flex-1 rounded-[0.875rem] bg-card" />)}
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-9 w-20 rounded-full" />)}
        </div>
      </div>
      <div className="flex flex-1">
        <div className="w-full px-2 py-5 lg:max-w-115 lg:border-r lg:border-border side:pl-9"><MatchRowsSkeleton /></div>
        <div className="hidden flex-1 p-10 lg:block"><MatchSummarySkeleton /></div>
      </div>
    </div>
  )
}
