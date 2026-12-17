const ROLE_LABELS: Record<string, string> = { USER: "Aluno", MONITOR: "Monitor", ADMIN: "Admin" }

export const roleLabel = (role = "USER") => ROLE_LABELS[role] ?? role
