import { z } from "zod"
import { MESSAGING_API } from "@/core/config/endpoints"
import { api } from "@/lib/axios"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"
import { activitySchema, followSchema, preferencesSchema, type Follow, type Preferences } from "../schemas/notification-schema"

export type FollowChoice = Pick<Follow, "target_type" | "target_id" | "notify_start" | "notify_score" | "notify_result">

const followPath = ({ target_type, target_id }: Pick<Follow, "target_type" | "target_id">) =>
  `${MESSAGING_API}/follows/${target_type}/${target_id}`

export async function listFollows(signal?: AbortSignal) {
  const { data } = await api.get(`${MESSAGING_API}/follows`, { signal })
  return envelopeSchema(z.array(followSchema)).parse(data).data
}

export async function saveFollow({ target_type, target_id, ...choices }: FollowChoice) {
  const { data } = await api.put(followPath({ target_type, target_id }), choices)
  return envelopeSchema(followSchema).parse(data).data
}

export async function removeFollow(follow: Pick<Follow, "target_type" | "target_id">) {
  await api.delete(followPath(follow))
}

export async function getPreferences(signal?: AbortSignal) {
  const { data } = await api.get(`${MESSAGING_API}/preferences`, { signal })
  return envelopeSchema(preferencesSchema).parse(data).data
}

export async function savePreferences(preferences: Preferences) {
  const { data } = await api.put(`${MESSAGING_API}/preferences`, preferences)
  return envelopeSchema(preferencesSchema).parse(data).data
}

export async function listActivity(signal?: AbortSignal) {
  const { data } = await api.get(`${MESSAGING_API}/activity`, { signal })
  return envelopeSchema(z.array(activitySchema)).parse(data).data
}

export async function sendTestPush() {
  await api.post(`${MESSAGING_API}/test`)
}

export async function registerDevice(token: string) {
  await api.post(`${MESSAGING_API}/device-token`, { token, platform: "WEB" })
}

export async function removeDevice(token: string) {
  await api.delete(`${MESSAGING_API}/device-token`, { data: { token } })
}
