import { cn } from "@/lib/utils"
import type { TreeNode } from "../utils/bracket-standing"
import type { BracketRound } from "../utils/bracket-rounds"

type Props = { roots: TreeNode[]; rounds: BracketRound[]; card: (match: TreeNode["match"]) => React.ReactNode }

const LINE = "absolute border-border-strong"

function Node({ node, card }: { node: TreeNode; card: Props["card"] }) {
  const { match, feeders } = node
  return (
    <div className="flex items-center justify-end">
      {feeders.length > 0 && (
        <div className="flex flex-col">
          {feeders.map((feeder, index) => (
            <div key={feeder.match.match_id} className="relative flex justify-end py-1 pr-4">
              <Node node={feeder} card={card} />
              <span aria-hidden className={cn(LINE, "top-1/2 right-0 w-4 border-t")} />
              {feeders.length > 1 && <span aria-hidden className={cn(LINE, "right-0 border-r", index === 0 ? "top-1/2 bottom-0" : index === feeders.length - 1 ? "top-0 bottom-1/2" : "inset-y-0")} />}
            </div>
          ))}
        </div>
      )}
      <div className={cn("relative w-60 shrink-0", feeders.length > 0 && "ml-4")}>
        {feeders.length > 0 && <span aria-hidden className={cn(LINE, "top-1/2 -left-4 w-4 border-t")} />}
        <span className="sr-only">{match.round_name}</span>
        <ul>{card(match)}</ul>
      </div>
    </div>
  )
}

/** Chave ligada: cada confronto à direita dos dois que o alimentam. */
export function BracketTree({ roots, rounds, card }: Props) {
  const columns = [...new Map(rounds.map((round) => [round.order, round])).values()]
  return (
    <div className="overflow-x-auto p-0.5 pb-2">
      <div className="w-fit space-y-2">
        <div aria-hidden className="flex gap-8">
          {columns.map((round) => (
            <h4 key={round.order} className="type-overline w-60 text-muted-foreground">
              {round.name}
            </h4>
          ))}
        </div>
        {roots.map((root) => (
          <Node key={root.match.match_id} node={root} card={card} />
        ))}
      </div>
    </div>
  )
}
