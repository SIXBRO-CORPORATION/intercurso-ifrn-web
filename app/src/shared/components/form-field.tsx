import type { ReactNode } from "react"
import { CircleAlert } from "lucide-react"
import { cn } from "@/lib/utils"
import { fieldClass } from "@/shared/components/ui/field-class"

/** Campo das telas do monitor: fundo `muted`, sem borda até receber foco ou erro. */
export const formFieldClass = cn(fieldClass, "border-transparent")

/** Rótulo pequeno em negrito, como "Nome *" nos formulários do monitor. */
export const formLabelClass = "type-small font-bold text-muted-foreground"

/** Título de seção em caixa alta ("EQUIPE", "COMO SE JOGA"). */
export const sectionLabelClass = "text-xs font-extrabold tracking-[0.1em] text-faint uppercase"

type Props = {
  id: string
  label: ReactNode
  required?: boolean
  error?: string
  hint?: ReactNode
  className?: string
  children: ReactNode
}

/** Rótulo, campo e erro (ou dica) em coluna. O erro usa `${id}-error` para o aria-describedby do campo. */
export function FormField({ id, label, required, error, hint, className, children }: Props) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className={formLabelClass}>
        {label}
        {required && (
          <>
            {" "}
            <span aria-hidden className="text-danger-text">
              *
            </span>
          </>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="flex items-center gap-1.5 type-small font-semibold text-danger-text">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : (
        hint && <p className="type-small text-faint">{hint}</p>
      )}
    </div>
  )
}
