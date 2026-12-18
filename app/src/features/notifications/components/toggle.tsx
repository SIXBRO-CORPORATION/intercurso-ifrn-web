type Props = { label: string; hint: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }

export function Toggle({ label, hint, checked, disabled, onChange }: Props) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center justify-between gap-4">
      <span className="flex flex-col">
        <span className="font-semibold">{label}</span>
        <span className="type-small text-muted-foreground">{hint}</span>
      </span>
      <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    </label>
  )
}
