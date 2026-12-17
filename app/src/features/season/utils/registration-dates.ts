import type { Season } from "../schemas/season-schema"
import type { EditSeasonDatesInput } from "../repositories/season-repository"

export const REASON_MAX_LENGTH = 500

const INVALID = "Informe uma data válida."
const END_AFTER_START = "O encerramento deve ser depois da abertura."

const toDate = (value: string | null | undefined) => (value ? new Date(value) : null)
const isValid = (date: Date | null): date is Date => date !== null && !Number.isNaN(date.getTime())

type Field = keyof EditSeasonDatesInput

// Datas em datetime-local (horário local), como no formulário de criação. Espelha o PATCH /dates do backend.
export function validateEditDates(
  season: Pick<Season, "status" | "registration_start_date">,
  input: EditSeasonDatesInput,
  now: Date,
) {
  const errors: Partial<Record<Field, string>> = {}
  const start = toDate(input.registration_start_date)
  const end = toDate(input.registration_end_date)

  if (!start && !end) errors.registration_end_date = "Informe ao menos uma data para atualizar."
  if (start) {
    if (!isValid(start)) errors.registration_start_date = INVALID
    else if (season.status === "REGISTRATION_OPEN") errors.registration_start_date = "Não é possível alterar a abertura após o início das inscrições."
    else if (start < now) errors.registration_start_date = "A abertura deve ser agora ou no futuro."
  }
  if (end && !errors.registration_end_date) {
    const effectiveStart = start ?? toDate(season.registration_start_date)
    if (!isValid(end)) errors.registration_end_date = INVALID
    else if (!isValid(effectiveStart) || (!errors.registration_start_date && end <= effectiveStart)) errors.registration_end_date = END_AFTER_START
  }
  if ((input.reason?.trim().length ?? 0) > REASON_MAX_LENGTH) errors.reason = `Use no máximo ${REASON_MAX_LENGTH} caracteres.`
  return errors
}

// Espelha o POST /reopen-registration: o encerramento é obrigatório, futuro e depois da abertura.
export function validateReopenEnd(season: Pick<Season, "registration_start_date">, end: string, now: Date) {
  const date = toDate(end)
  if (!isValid(date)) return "Informe a nova data de encerramento."
  if (date <= now) return "O encerramento deve ser depois de agora."
  const start = toDate(season.registration_start_date)
  if (isValid(start) && date <= start) return END_AFTER_START
  return null
}
