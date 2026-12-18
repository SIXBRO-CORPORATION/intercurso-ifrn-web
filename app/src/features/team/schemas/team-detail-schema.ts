import { z } from "zod"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"
import { TEAM_STATUSES } from "./team-schema"

export const teamMemberSchema = z.object({
    user_id: z.string(),
    name: z.string(),
    photo: z.string().nullish(),
    /** Doação do integrante; ausente é tratado como pendente. */
    has_donated: z.boolean().nullish().transform((value) => value ?? false),
    joined_at: z.string().nullish(),
    /** "MALE" ou "FEMALE"; a regra da modalidade mista conta por aqui. */
    gender: z.string().nullish(),
    /** Quem confirmou a doação e quando. O backend grava, mas o `TeamMemberResponse` ainda não devolve: tratado como opcional. */
    donation_confirmed_by: z.string().nullish(),
    donation_confirmed_at: z.string().nullish(),
})

export const teamNextMatchSchema = z.object({
    match_id: z.string(),
    scheduled_date: z.string().nullish(),
    opponent_name: z.string().nullish(),
})

/** `GET /api/team/{id}`: `invite_token` só chega para o dono e para o monitor. */
export const teamDetailSchema = z.object({
    team_id: z.string(),
    name: z.string(),
    modality_id: z.string().nullish(),
    modality_name: z.string().nullish(),
    season_name: z.string().nullish(),
    status: z.enum(TEAM_STATUSES),
    photo: z.string().nullish(),
    owner_id: z.string().nullish(),
    captain_id: z.string().nullish(),
    max_members: z.number().int().nullish(),
    invite_token: z.string().nullish(),
    submitted_at: z.string().nullish(),
    /** Motivo informado pelo monitor ao rejeitar; só faz sentido com `status` REJECTED. */
    rejection_reason: z.string().nullish(),
    /** O backend diz se a equipe pode ser submetida e, se não, por quê. Ausente = decide a regra local. */
    can_submit: z.boolean().nullish(),
    submit_blocked_reason: z.string().nullish(),
    /** Ausente = o dono pode tentar; o backend recusa com mensagem se não puder. */
    can_return_to_draft: z.boolean().nullish(),
    /** Para o monitor: o backend diz se dá para aprovar e, se não, por quê. Ausente = decide a regra local. */
    can_approve: z.boolean().nullish(),
    approve_blocked_reason: z.string().nullish(),
    next_match: teamNextMatchSchema.nullish(),
    members: z.array(teamMemberSchema).nullish().transform((value) => value ?? []),
})

export const teamDetailResponseSchema = envelopeSchema(teamDetailSchema)

/** O corpo das ações (capitão, remover, sair, excluir, novo convite) não é usado, e pode vir vazio (204): a tela busca a equipe de novo. */
export const teamActionResponseSchema = z.object({ data: z.unknown().optional() }).nullish().or(z.literal(""))

export type TeamMember = z.infer<typeof teamMemberSchema>
export type TeamNextMatch = z.infer<typeof teamNextMatchSchema>
export type TeamDetail = z.infer<typeof teamDetailSchema>
