import { TEAM_API, TEAM_INVITE_API } from "@/core/config/endpoints"
import { api } from "@/lib/axios"
import { joinTeamResponseSchema, teamInviteResponseSchema } from "../schemas/invite-schema"
import { createdTeamResponseSchema, teamListSchema, teamRosterSchema, type TeamStatus } from "../schemas/team-schema"

/** `mine`: só equipes das quais o usuário participa; sem ele, monitor e admin recebem todas. */
export type TeamFilters = { modalityId?: string; seasonId?: string; status?: TeamStatus; mine?: boolean }

export async function listTeams({ modalityId, seasonId, status, mine }: TeamFilters, signal: AbortSignal) {
    const params: Record<string, string> = {}
    if (mine) params.mine = "true"
    if (modalityId) params.modality_id = modalityId
    if (seasonId) params.season_id = seasonId
    if (status) params.status = status
    const { data } = await api.get(TEAM_API, { params, signal })
    return teamListSchema.parse(data).data ?? []
}

export type CreateTeamInput = { name: string; modalityId: string; photo?: File | null }

export async function createTeam({ name, modalityId, photo }: CreateTeamInput) {
    const body = new FormData()
    body.append("name", name)
    body.append("modality_id", modalityId)
    if (photo) body.append("photo", photo)
    const { data } = await api.post(TEAM_API, body)
    return createdTeamResponseSchema.parse(data).data
}

export async function getTeamRoster(teamId: string, signal?: AbortSignal) {
    const { data } = await api.get(`${TEAM_API}${teamId}`, { signal })
    return teamRosterSchema.parse(data).data
}

export async function getTeamInvite(token: string, signal: AbortSignal) {
    const { data } = await api.get(`${TEAM_INVITE_API}${encodeURIComponent(token)}`, { signal })
    return teamInviteResponseSchema.parse(data).data
}

export async function joinTeam(token: string) {
    const { data } = await api.post(`${TEAM_INVITE_API}${encodeURIComponent(token)}/join`)
    joinTeamResponseSchema.parse(data)
}
