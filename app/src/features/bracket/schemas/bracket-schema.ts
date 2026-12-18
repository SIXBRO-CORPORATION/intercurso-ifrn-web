import { z } from "zod"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"

export const BRACKET_STATUSES = ["DRAFT", "ACTIVE", "FINISHED"] as const
export const BRACKET_FORMATS = ["KNOCKOUT", "GROUP_STAGE_KNOCKOUT", "ROUND_ROBIN", "TRIANGULAR"] as const

export const bracketSummarySchema = z.object({
  bracket_id: z.string(),
  season_id: z.string(),
  modality_id: z.string(),
  modality_name: z.string().nullish(),
  format: z.enum(BRACKET_FORMATS),
  status: z.enum(BRACKET_STATUSES),
  total_matches: z.number().int(),
  started_matches: z.number().int(),
  finished_matches: z.number().int(),
  available_actions: z.array(z.string()),
})

export const bracketMatchSchema = z.object({
  match_id: z.string(),
  bracket_id: z.string(),
  group_name: z.string().nullish(),
  team1_id: z.string().nullish(),
  team1_name: z.string().nullish(),
  team2_id: z.string().nullish(),
  team2_name: z.string().nullish(),
  scheduled_date: z.string().nullish(),
  match_type: z.string(),
  match_category: z.string(),
  status: z.enum(["SCHEDULED", "IN_PROGRESS", "FINISHED"]),
  round_name: z.string().nullish(),
  round_order: z.number().int().nullish(),
  team1_score: z.number().int().nullish(),
  team2_score: z.number().int().nullish(),
  team1_penalty_score: z.number().int().nullish(),
  team2_penalty_score: z.number().int().nullish(),
  winner_id: z.string().nullish(),
  next_match_id: z.string().nullish(),
})

const groupTeamSchema = z.object({
  team_id: z.string(),
  team_name: z.string().nullish(),
  points: z.number().int(),
  wins: z.number().int(),
  draws: z.number().int(),
  losses: z.number().int(),
  goals_for: z.number().int(),
  goals_against: z.number().int(),
  goals_difference: z.number().int(),
  best_position: z.number().int().nullish(),
  worst_position: z.number().int().nullish(),
  tiebreak_criterion: z.string().nullish(),
})

const groupSchema = z.object({
  group_id: z.string(),
  name: z.string(),
  display_order: z.number().int().nullish(),
  teams: z.array(groupTeamSchema),
})

export const bracketDetailSchema = bracketSummarySchema.extend({
  classified_per_group: z.number().int().nullish(),
  groups: z.array(groupSchema),
  matches: z.array(bracketMatchSchema),
})

export const bracketListResponseSchema = envelopeSchema(z.array(bracketSummarySchema).nullable())
export const bracketDetailResponseSchema = envelopeSchema(bracketDetailSchema)
export const bracketMatchListResponseSchema = envelopeSchema(z.array(bracketMatchSchema))

export type BracketSummary = z.infer<typeof bracketSummarySchema>
export type BracketDetail = z.infer<typeof bracketDetailSchema>
export type BracketMatch = z.infer<typeof bracketMatchSchema>

export const bracketPreviewSchema = z.object({
  modality_id: z.string(),
  format: z.enum(BRACKET_FORMATS),
  team_count: z.number().int(),
  byes_estimated: z.number().int(),
  suggested_configuration: z.record(z.string(), z.unknown()),
  total_matches_estimated: z.number().int(),
  matches_by_round: z.array(z.number().int()),
})

export const bracketCreatedSchema = z.object({
  bracket_id: z.string(),
  season_id: z.string(),
  modality_id: z.string(),
  format: z.enum(BRACKET_FORMATS),
  configuration: z.record(z.string(), z.unknown()),
  status: z.enum(BRACKET_STATUSES),
  teams_count: z.number().int(),
  groups_created: z.number().int(),
  matches_created: z.number().int(),
  byes_created: z.number().int(),
  season_transitioned_to_in_progress: z.boolean(),
})

export const bracketPreviewResponseSchema = envelopeSchema(bracketPreviewSchema)
export const bracketCreatedResponseSchema = envelopeSchema(bracketCreatedSchema)

export type BracketFormat = (typeof BRACKET_FORMATS)[number]
export type BracketPreview = z.infer<typeof bracketPreviewSchema>
export type BracketCreated = z.infer<typeof bracketCreatedSchema>

// MatchResponse do PATCH: sem nomes das equipes, grupo, rodada ou local.
const updatedMatchSchema = bracketMatchSchema.pick({
  match_id: true,
  bracket_id: true,
  team1_id: true,
  team2_id: true,
  scheduled_date: true,
  status: true,
  match_type: true,
  match_category: true,
})

export const bracketMatchUpdatedResponseSchema = envelopeSchema(updatedMatchSchema)
export const bracketMatchDeletedResponseSchema = envelopeSchema(z.object({ match_id: z.string() }))
