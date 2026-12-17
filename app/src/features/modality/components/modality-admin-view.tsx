"use client"

import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Alert, AlertDescription } from "@/shared/components/ui/alert"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { useAllModalities } from "../hooks/use-modalities"
import { useSetModalityActive } from "../hooks/use-modality-mutations"
import { parseModalityError } from "../utils/modality-error"
import { getGenderModeLabel, getTeamSizeLabel } from "../utils/modality-rules"

// Tela provisória (design em revisão): lista administrativa com ativar/desativar. O cadastro usa useCreateModality.
export function ModalityAdminView() {
  const modalities = useAllModalities()
  const toggle = useSetModalityActive()

  if (modalities.isPending) return <ListSkeleton label="Carregando modalidades…" />
  if (!modalities.data) {
    return (
      <ErrorState
        title="Não foi possível carregar as modalidades."
        description="Verifique sua conexão e tente de novo."
        onRetry={() => modalities.refetch()}
      />
    )
  }
  if (modalities.data.length === 0) {
    return <EmptyState title="Nenhuma modalidade cadastrada." description="As modalidades criadas aparecem aqui." />
  }

  return (
    <div className="space-y-6">
      {toggle.isError && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            {parseModalityError(toggle.error, "Não foi possível alterar a modalidade. Tente de novo.").message}
          </AlertDescription>
        </Alert>
      )}
      <Card asChild>
        <ul className="divide-y divide-border px-6 py-2">
          {modalities.data.map((modality) => (
            <li key={modality.modality_id} className="flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1">
                <p className="type-h3 truncate">{modality.name}</p>
                <p className="type-small text-muted-foreground">
                  {getGenderModeLabel(modality.gender_mode)}, {getTeamSizeLabel(modality)}
                </p>
              </div>
              <Badge variant={modality.active ? "success" : "neutral"}>{modality.active ? "Ativa" : "Inativa"}</Badge>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={toggle.isPending}
                onClick={() => toggle.mutate({ id: modality.modality_id, active: !modality.active })}
              >
                {modality.active ? "Desativar" : "Ativar"}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
