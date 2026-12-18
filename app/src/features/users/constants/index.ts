import type { UserRole } from "../schemas/user-schema"

export const ROLE_LABELS: Record<UserRole, string> = { USER: "Aluno", MONITOR: "Monitor", ADMIN: "Admin" }
export const USERS_PAGE_SIZE = 20
