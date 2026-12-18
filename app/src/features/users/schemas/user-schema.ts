import { z } from "zod"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"

export const USER_ROLES = ["USER", "MONITOR", "ADMIN"] as const
// USER nasce no primeiro login pelo SUAP; o backend recusa criar por aqui.
export const STAFF_ROLES = ["MONITOR", "ADMIN"] as const

const userSchema = z.object({
  user_id: z.string(),
  name: z.string(),
  email: z.string().nullish(),
  matricula: z.string(),
  role: z.enum(USER_ROLES),
  atleta: z.boolean(),
  active: z.boolean(),
})

export const userResponseSchema = envelopeSchema(userSchema)

export const userPageSchema = envelopeSchema(
  z.object({ items: z.array(userSchema), total: z.number().int(), page: z.number().int(), size: z.number().int() }),
)

// Campos de formulário chegam como texto; vazio vira ausente.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema.optional())

const name = z.string().trim().min(3, "Informe o nome (pelo menos 3 caracteres).").max(255, "Use no máximo 255 caracteres.")
const email = optional(z.string().trim().pipe(z.email("Informe um e-mail válido.")))

export const createUserFormSchema = z.object({
  name,
  email,
  cpf: z.string().trim().regex(/^\d{11}$/, "Informe os 11 dígitos do CPF, sem pontos nem traço."),
  matricula: z.string().trim().regex(/^\d{1,14}$/, "Informe a matrícula com até 14 dígitos."),
  role: z.enum(STAFF_ROLES, "Selecione o papel."),
})

// A edição abre preenchida; o que vai no PATCH é a diferença (`userChanges`).
export const editUserFormSchema = z.object({
  name,
  email,
  role: z.enum(USER_ROLES, "Selecione o papel."),
  atleta: z.enum(["true", "false"]).transform((value) => value === "true"),
  active: z.enum(["true", "false"]).transform((value) => value === "true"),
})

export type UserRole = (typeof USER_ROLES)[number]
export type CreateUserInput = z.output<typeof createUserFormSchema>
export type CreateUserFormInput = z.input<typeof createUserFormSchema>
export type EditUserValues = z.output<typeof editUserFormSchema>
export type EditUserFormInput = z.input<typeof editUserFormSchema>
export type UpdateUserInput = { user_id: string } & Partial<EditUserValues>
export type User = z.infer<typeof userSchema>
// Valores dos campos de filtro; vazio significa "todos".
export type UserFilters = { q: string; role: UserRole | ""; active: "true" | "false" | ""; atleta: "true" | "false" | ""; page: number }
