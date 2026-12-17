// Só o que o monitor mudou vai em `configuration`; sem mudança, o backend usa a sugestão.
export function diffConfiguration(suggested: Record<string, unknown>, edited: Record<string, unknown>) {
  const changes: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(edited)) {
    if (value !== suggested[key] && value !== undefined) changes[key] = value
  }
  return Object.keys(changes).length ? { ...suggested, ...changes } : undefined
}

export const isEditableConfiguration = (value: unknown): value is number | boolean => typeof value === "number" || typeof value === "boolean"
