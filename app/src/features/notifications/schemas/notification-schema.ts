import { z } from "zod"

export const followSchema = z.object({
  target_type: z.enum(["MATCH", "TEAM"]),
  target_id: z.string(),
  notify_start: z.boolean(),
  notify_score: z.boolean(),
  notify_result: z.boolean(),
  name: z.string().nullish(),
  scheduled_date: z.string().nullish(),
})

export const preferencesSchema = z.object({ quiet_during_class: z.boolean(), team_updates: z.boolean() })

export const activitySchema = z.object({
  type: z.enum(["MATCH_LIVE", "MATCH_FINISHED", "TEAM_APPROVED", "MEMBER_JOINED", "DONATION_CONFIRMED"]),
  title: z.string(),
  at: z.string().nullish(),
  match_id: z.string().nullish(),
  team_id: z.string().nullish(),
})

export type Follow = z.infer<typeof followSchema>
export type Preferences = z.infer<typeof preferencesSchema>
export type Activity = z.infer<typeof activitySchema>
