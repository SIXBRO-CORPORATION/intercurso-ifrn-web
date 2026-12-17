"use client"

import Link from "next/link"
import { Plus } from "lucide-react"
import { href } from "@/core/routes/route-registry"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/components/request-states"
import { Alert, AlertDescription } from "@/shared/components/ui/alert"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { useAllModalities } from "../hooks/use-modalities"
import { useSetModalityActive } from "../hooks/use-modality-mutations"
import { parseModalityError } from "../utils/modality-error"
import { getGenderModeLabel, getTeamSizeLabel } from "../utils/modality-rules"

function NewModalityLink() {
  return (
    <Button asChild size="sm" className="self-end">
      <Link href={href("createModality")}>
        <Plus aria-hidden />
        Nova modalidade
      </Link>
    </Button>
  )
}

export function ModalityAdminView() {
  const modalities = useAllModalities()
  const toggle = useSetModalityActive()

  if (modalities.isPending) return <ListSkeleton label="Carregando modalidades…" />
  if (modalities.isError) {
    return (
      <ErrorState
        title="Não foi possível carregar as modalidades."
        description="Verifique sua conexão e tente novamente."
        onRetry={() => modalities.refetch()}
      />
    )
  }
  if (modalities.data.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <NewModalityLink />
        <EmptyState title="Nenhuma modalidade cadastrada." description="As modalidades criadas aparecem aqui." />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <NewModalityLink />
      {toggle.isError && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            {parseModalityError(toggle.error, "Não foi possível alterar a modalidade. Tente novamente.").message}
          </AlertDescription>
        </Alert>
      )}
      <Card asChild>
        <ul className="divide-y divide-border">
          {modalities.data.map((modality) => (
            <li key={modality.modality_id} className="flex min-h-15 items-center gap-3 px-4 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{modality.name}</p>
                <p className="type-small text-muted-foreground">
                  {getGenderModeLabel(modality.gender_mode)} · {getTeamSizeLabel(modality)}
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
