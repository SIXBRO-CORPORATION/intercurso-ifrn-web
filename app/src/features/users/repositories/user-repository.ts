import { USER_API } from "@/core/config/endpoints"
import { api } from "@/lib/axios"
import { userResponseSchema, type CreateUserInput, type UpdateUserInput } from "../schemas/user-schema"

export async function createUser(input: CreateUserInput) {
  const { data } = await api.post(USER_API, input)
  return userResponseSchema.parse(data).data
}

export async function updateUser({ user_id, ...changes }: UpdateUserInput) {
  const { data } = await api.patch(`${USER_API}${encodeURIComponent(user_id)}`, changes)
  return userResponseSchema.parse(data).data
}
