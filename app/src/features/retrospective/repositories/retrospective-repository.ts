import { RETROSPECTIVE_API } from "@/core/config/endpoints"
import { api } from "@/lib/axios"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"
import { badgesSchema, campusSchema, mineSchema, teamStorySchema } from "../schemas/retrospective-schema"

async function get<T>(path: string, parse: (data: unknown) => T, signal?: AbortSignal) {
  const { data } = await api.get(`${RETROSPECTIVE_API}${path}`, { signal })
  return parse(data)
}

// `null` enquanto nenhuma temporada foi encerrada.
export const getCampus = (signal?: AbortSignal) => get("", (data) => envelopeSchema(campusSchema.nullable()).parse(data).data, signal)
export const getMine = (signal?: AbortSignal) => get("/me", (data) => envelopeSchema(mineSchema.nullable()).parse(data).data, signal)
export const getTeamStory = (teamId: string, signal?: AbortSignal) => get(`/teams/${teamId}`, (data) => envelopeSchema(teamStorySchema).parse(data).data, signal)
export const getBadges = (signal?: AbortSignal) => get("/badges", (data) => envelopeSchema(badgesSchema).parse(data).data, signal)

export async function recordViews(matchIds: string[]) {
  await api.post(`${RETROSPECTIVE_API}/views`, { match_ids: matchIds })
}
