import type { EditUserValues, User } from "../schemas/user-schema"

// O formulário apara os textos; o cadastro pode ter espaço nas pontas.
const trimmed = (value: unknown) => (typeof value === "string" ? value.trim() : value)

/** Só o que difere do cadastro: o PATCH altera o que vai no corpo. */
export function userChanges(user: User, values: EditUserValues) {
  return Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== undefined && value !== trimmed(user[key as keyof EditUserValues]))) as Partial<EditUserValues>
}
