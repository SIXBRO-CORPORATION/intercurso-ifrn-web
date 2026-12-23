import { z } from "zod"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"
import { TEAM_STATUSES } from "./team-schema"

/** A API manda "M" ou "F"; a feature conta por "MALE" e "FEMALE", como a sessão. */
const toGender = (gender: string | null | undefined): string | null => (gender === "M" ? "MALE" : gender === "F" ? "FEMALE" : null)

export const teamMemberSchema = z.object({
    user_id: z.string(),
    name: z.string(),
    photo: z.string().nullish(),
    /** "DONATION_CONFIRMED" quando a doação foi confirmada; vira `has_donated`. */
    donation_status: z.string().nullish(),
    joined_at: z.string().nullish(),
    /** A regra da modalidade mista conta por aqui. */
    gender: z.string().nullish().transform(toGender).optional(),
    /** Quem confirmou a doação e quando. O backend grava, mas o `TeamMemberResponse` ainda não devolve: tratado como opcional. */
    donation_confirmed_by: z.string().nullish(),
    donation_confirmed_at: z.string().nullish(),
}).transform(({ donation_status, ...member }) => ({ ...member, has_donated: donation_status === "DONATION_CONFIRMED" }))

const nextMatchTeamSchema = z.object({ team_id: z.string(), name: z.string() })

export const teamNextMatchSchema = z.object({
    match_id: z.string(),
    scheduled_date: z.string().nullish(),
    team1: nextMatchTeamSchema.nullish(),
    team2: nextMatchTeamSchema.nullish(),
})

/** O próximo jogo visto de dentro da sala: só interessa quem está do outro lado. */
export type TeamNextMatch = { match_id: string; scheduled_date?: string | null; opponent_name?: string | null }

function toNextMatch({ team1, team2, ...match }: z.infer<typeof teamNextMatchSchema>, teamId: string): TeamNextMatch {
    const opponent = [team1, team2].find((team) => team && team.team_id !== teamId)
    return { ...match, opponent_name: opponent?.name }
}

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
    /** Grafia da API, com dois "m"; vira `submitted_at`. */
    submmited_at: z.string().nullish(),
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
}).transform(({ submmited_at, next_match, ...team }): typeof team & { submitted_at?: string | null; next_match?: TeamNextMatch | null } => ({
    ...team,
    submitted_at: submmited_at,
    next_match: next_match && toNextMatch(next_match, team.team_id),
}))

export const teamDetailResponseSchema = envelopeSchema(teamDetailSchema)

/** O corpo das ações (capitão, remover, sair, excluir, novo convite) não é usado, e pode vir vazio (204): a tela busca a equipe de novo. */
export const teamActionResponseSchema = z.object({ data: z.unknown().optional() }).nullish().or(z.literal(""))

export type TeamMember = z.infer<typeof teamMemberSchema>
export type TeamDetail = z.infer<typeof teamDetailSchema>
