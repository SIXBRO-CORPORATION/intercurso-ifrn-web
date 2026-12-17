import { USER_API } from "@/core/config/endpoints"
import { api } from "@/lib/axios"
import { USERS_PAGE_SIZE } from "../constants"
import { userPageSchema, userResponseSchema, type CreateUserInput, type UpdateUserInput, type UserFilters } from "../schemas/user-schema"

export async function createUser(input: CreateUserInput) {
  const { data } = await api.post(USER_API, input)
  return userResponseSchema.parse(data).data
}

export async function updateUser({ user_id, ...changes }: UpdateUserInput) {
  const { data } = await api.patch(`${USER_API}${encodeURIComponent(user_id)}`, changes)
  return userResponseSchema.parse(data).data
}


export async function listUsers(filters: UserFilters, signal: AbortSignal) {
  const params = Object.fromEntries(
    Object.entries({ ...filters, q: filters.q.trim(), size: USERS_PAGE_SIZE }).filter(([, value]) => value !== ""),
  )
  const { data } = await api.get(USER_API, { params, signal })
  return userPageSchema.parse(data).data
}
