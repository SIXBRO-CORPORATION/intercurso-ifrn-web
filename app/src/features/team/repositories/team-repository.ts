import { TEAM_API, TEAM_INVITE_API } from "@/core/config/endpoints"
import { api, UPLOAD_TIMEOUT_MS } from "@/lib/axios"
import { joinTeamResponseSchema, teamInviteResponseSchema } from "../schemas/invite-schema"
import { teamActionResponseSchema, teamDetailResponseSchema } from "../schemas/team-detail-schema"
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
    const { data } = await api.post(TEAM_API, body, { timeout: UPLOAD_TIMEOUT_MS })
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

export async function getTeam(teamId: string, signal: AbortSignal) {
    const { data } = await api.get(`${TEAM_API}${encodeURIComponent(teamId)}`, { signal })
    return teamDetailResponseSchema.parse(data).data
}

const memberUrl = (teamId: string, userId: string) => `${TEAM_API}${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}`

export async function setTeamCaptain(teamId: string, userId: string) {
    const { data } = await api.patch(`${memberUrl(teamId, userId)}/captain`)
    teamActionResponseSchema.parse(data)
}

export async function removeTeamMember(teamId: string, userId: string) {
    const { data } = await api.delete(memberUrl(teamId, userId))
    teamActionResponseSchema.parse(data)
}

export async function leaveTeam(teamId: string) {
    const { data } = await api.delete(`${TEAM_API}${encodeURIComponent(teamId)}/leave`)
    teamActionResponseSchema.parse(data)
}

export async function deleteTeam(teamId: string) {
    const { data } = await api.delete(`${TEAM_API}${encodeURIComponent(teamId)}`)
    teamActionResponseSchema.parse(data)
}

export async function regenerateTeamInvite(teamId: string) {
    const { data } = await api.post(`${TEAM_API}${encodeURIComponent(teamId)}/invite/regenerate`)
    teamActionResponseSchema.parse(data)
}

export async function submitTeam(teamId: string) {
    const { data } = await api.patch(`${TEAM_API}${encodeURIComponent(teamId)}/submit`)
    teamActionResponseSchema.parse(data)
}

export async function returnTeamToDraft(teamId: string) {
    const { data } = await api.patch(`${TEAM_API}${encodeURIComponent(teamId)}/return-to-draft`)
    teamActionResponseSchema.parse(data)
}

export async function confirmMemberDonation(teamId: string, userId: string) {
    const { data } = await api.patch(`${memberUrl(teamId, userId)}/confirm-donation`)
    teamActionResponseSchema.parse(data)
}

export async function approveTeam(teamId: string) {
    const { data } = await api.patch(`${TEAM_API}${encodeURIComponent(teamId)}/approve`)
    teamActionResponseSchema.parse(data)
}

/** O backend exige o motivo, de 1 a 500 caracteres (nome do campo a confirmar com o backend). */
export async function rejectTeam(teamId: string, reason: string) {
    const { data } = await api.patch(`${TEAM_API}${encodeURIComponent(teamId)}/reject`, { reason })
    teamActionResponseSchema.parse(data)
}
