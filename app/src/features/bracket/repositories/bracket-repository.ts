import { BRACKET_API } from "@/core/config/endpoints"
import { api } from "@/lib/axios"
import {
  bracketCreatedResponseSchema,
  bracketDetailResponseSchema,
  bracketListResponseSchema,
  bracketMatchListResponseSchema,
  bracketPreviewResponseSchema,
  type BracketFormat,
} from "../schemas/bracket-schema"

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

export async function previewBracket({ modalityId, format }: { modalityId: string; format: BracketFormat }, signal: AbortSignal) {
  const { data } = await api.get(`${BRACKET_API}preview`, { params: { modality_id: modalityId, format }, signal })
  return bracketPreviewResponseSchema.parse(data).data
}

export async function createBracket({ modalityId, format, configuration }: { modalityId: string; format: BracketFormat; configuration?: Record<string, unknown> }) {
  const { data } = await api.post(BRACKET_API, { modality_id: modalityId, format, configuration })
  return bracketCreatedResponseSchema.parse(data).data
}
