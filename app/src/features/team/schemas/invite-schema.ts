import { z } from "zod"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"

/** Equipe como o convite a mostra: dados de apresentação, sem a lista de membros. */
export const teamInviteSchema = z.object({
    team_id: z.string(),
    name: z.string(),
    modality_id: z.string().nullish(),
    modality_name: z.string().nullish(),
    season_name: z.string().nullish(),
    photo: z.string().nullish(),
    members_count: z.number().int().nullish().transform((value) => value ?? 0),
    max_members: z.number().int().nullish(),
    owner_id: z.string().nullish(),
    owner_name: z.string().nullish(),
    captain_id: z.string().nullish(),
    captain_name: z.string().nullish(),
})

export const teamInviteResponseSchema = envelopeSchema(teamInviteSchema)

/** O corpo da entrada não é usado: a tela segue com os dados do convite já carregado. */
export const joinTeamResponseSchema = z.object({ data: z.unknown().optional() })

export type TeamInvite = z.infer<typeof teamInviteSchema>
