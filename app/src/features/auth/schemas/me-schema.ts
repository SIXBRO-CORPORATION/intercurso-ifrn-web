import { z } from "zod"
import { envelopeSchema } from "@/shared/schemas/envelope-schema"

const meSchema = z.object({
  user_id: z.string(),
  name: z.string(),
  email: z.string().nullish(),
  matricula: z.string(),
  role: z.string(),
  atleta: z.boolean(),
  gender: z.enum(["M", "F"]).nullish(),
})

export const meResponseSchema = envelopeSchema(meSchema)

export type MeData = z.infer<typeof meSchema>
