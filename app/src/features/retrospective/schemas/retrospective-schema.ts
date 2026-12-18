import { z } from "zod"

export const BADGE_KEYS = [
  "GOAT", "CHAMPION", "DECISIVE", "TOP_SCORER", "WALL", "CONNECTOR", "LOYAL", "EVERYWHERE", "CLOSED_THE_TEAM", "CROWD", "VETERAN", "MULTISPORT",
] as const
const badgeKey = z.enum(BADGE_KEYS)

export const campusSchema = z.object({
  season: z.object({ id: z.string(), name: z.string(), year: z.number().nullish() }),
  matches: z.number(),
  points: z.number(),
  viewers: z.number(),
  champions: z.array(z.object({ modality: z.string(), team_id: z.string(), team: z.string(), score: z.string().nullish(), opponent: z.string().nullish() })),
  courses: z.array(z.object({ name: z.string(), views: z.number() })),
})

const athleteSchema = z.object({
  name: z.string(),
  team_id: z.string(),
  team: z.string(),
  modality: z.string(),
  matches: z.array(z.object({ match_id: z.string(), opponent: z.string(), score: z.string(), won: z.boolean(), goals: z.number() })),
  goals: z.number(),
  wins: z.number(),
  titles: z.number(),
  style: badgeKey.nullish(),
  moment: z.object({ match_id: z.string(), title: z.string(), minute: z.number(), viewers: z.number() }).nullish(),
  goat: z.boolean(),
  ranking: z.object({
    position: z.number(),
    total: z.number(),
    points: z.number(),
    gap: z.number(),
    around: z.array(z.object({ position: z.number(), name: z.string(), points: z.number(), me: z.boolean() })),
  }),
})

export const mineSchema = z.object({
  athlete: athleteSchema.nullable(),
  supporter: z.object({ watched: z.number(), finals_watched: z.number(), finals: z.number(), course: z.string().nullish() }),
  style: badgeKey.nullish(),
})

export const teamStorySchema = z.object({
  name: z.string(),
  modality: z.string(),
  champion: z.boolean(),
  created_at: z.string().nullish(),
  members: z.array(z.string()),
  matches: z.array(z.object({ match_id: z.string(), opponent: z.string(), score: z.string(), final: z.boolean() })),
  wins: z.number(),
  scorers: z.array(z.object({ name: z.string(), goals: z.number() })),
})

export const badgesSchema = z.object({
  seasons: z.number(),
  earned: z.array(z.object({ key: badgeKey, years: z.array(z.number()) })),
  progress: z.array(z.object({ key: badgeKey, current: z.number(), target: z.number() })),
})

export type BadgeKey = z.infer<typeof badgeKey>
export type Campus = z.infer<typeof campusSchema>
export type Mine = z.infer<typeof mineSchema>
