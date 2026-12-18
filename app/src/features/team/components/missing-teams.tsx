import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"

/** Parte das equipes não carregou: a tela segue com as demais, mas avisa que a lista está incompleta. */
export function MissingTeams({ count, onRetry }: { count: number; onRetry: () => void }) {
    if (!count) return null
    return (
        <div className="flex flex-wrap items-center gap-3">
            <InlineError>{count === 1 ? "1 equipe não carregou e está fora desta lista." : `${count} equipes não carregaram e estão fora desta lista.`}</InlineError>
            <Button size="sm" variant="secondary" onClick={onRetry}>
                Tentar de novo
            </Button>
        </div>
    )
}
