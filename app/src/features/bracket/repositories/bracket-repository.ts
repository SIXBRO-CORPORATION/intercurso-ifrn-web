import { BRACKET_API } from "@/core/config/endpoints"
import { api } from "@/lib/axios"
import { bracketDetailResponseSchema, bracketListResponseSchema, bracketMatchListResponseSchema } from "../schemas/bracket-schema"

export async function listBrackets(seasonId: string, signal: AbortSignal) {
  const { data } = await api.get(`${BRACKET_API}season/${encodeURIComponent(seasonId)}`, { signal })
  return bracketListResponseSchema.parse(data).data ?? []
}

export async function getBracket(id: string, signal: AbortSignal) {
  const { data } = await api.get(`${BRACKET_API}${encodeURIComponent(id)}`, { signal })
  return bracketDetailResponseSchema.parse(data).data
}

export async function listBracketMatches(id: string, signal: AbortSignal) {
  const { data } = await api.get(`${BRACKET_API}${encodeURIComponent(id)}/matches`, { signal })
  return bracketMatchListResponseSchema.parse(data).data
}
