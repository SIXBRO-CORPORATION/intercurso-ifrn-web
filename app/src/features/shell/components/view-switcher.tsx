"use client"

import Link from "next/link"
import { Check, ChevronRight } from "lucide-react"
import { DropdownMenu } from "radix-ui"
import { cn } from "@/lib/utils"
import { ViewIcon } from "../constants/icons"
import { roleLabel } from "../constants/roles"
import { setViewMode, viewHome, type ViewMode } from "../hooks/use-view-mode"

const OPTIONS: { mode: ViewMode; label: string; description: string }[] = [
  { mode: "student", label: roleLabel("USER"), description: "Início, jogos e sua equipe" },
  { mode: "monitor", label: roleLabel("MONITOR"), description: "Mesa, inscrições e chaves" },
  { mode: "admin", label: roleLabel("ADMIN"), description: "Temporada, modalidades e tudo do monitor" },
]

/** "Visualizar como", só do admin: muda o que aparece na tela, não as permissões. */
export function ViewSwitcher({ mode, userId }: { mode: ViewMode; userId: string }) {
  const current = OPTIONS.find((option) => option.mode === mode)!.label
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        title="Visualizar como"
        aria-label={`Visualizar como: ${current}`}
        className="group flex size-13 shrink-0 items-center justify-center gap-3 rounded-[0.875rem] border border-border-strong bg-card text-left outline-none focus-visible:ring-3 focus-visible:ring-ring data-[state=open]:border-text-secondary side:w-full side:justify-start side:px-3.5"
      >
        <ViewIcon className="size-5 shrink-0 text-text-secondary" aria-hidden />
        <span className="hidden flex-1 flex-col gap-px side:flex">
          <span className="text-[0.6875rem] font-extrabold tracking-[0.08em] text-faint uppercase">Visualizar como</span>
          <span className="type-body font-extrabold">{current}</span>
        </span>
        <ChevronRight className="hidden size-4 rotate-90 text-muted-foreground group-data-[state=open]:-rotate-90 side:block" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="right"
          align="start"
          sideOffset={16}
          aria-label="Visualizar como"
          className="z-50 flex w-85 max-w-[calc(100vw-7rem)] flex-col gap-0.5 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-popover outline-hidden"
        >
          <DropdownMenu.Label className="px-3.5 pt-2.5 pb-1.5 text-xs font-extrabold tracking-[0.1em] text-faint uppercase">Visualizar como</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={mode} className="flex flex-col gap-0.5">
            {OPTIONS.map((option) => (
              <DropdownMenu.RadioItem key={option.mode} value={option.mode} asChild>
                <Link
                  href={viewHome(option.mode)}
                  onClick={(event) => {
                    // Abrir em outra aba não troca a visão desta.
                    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) setViewMode(option.mode, userId)
                  }}
                  className={cn(
                    "flex cursor-pointer items-center gap-3.5 rounded-[0.875rem] p-3.5 outline-none data-highlighted:bg-selected",
                    option.mode === mode && "bg-muted",
                  )}
                >
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-base font-extrabold">{option.label}</span>
                    <span className="type-small text-muted-foreground">{option.description}</span>
                  </span>
                  {option.mode === mode && <Check className="size-4.5" aria-hidden />}
                </Link>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <p className="px-3.5 py-2.5 text-xs leading-[1.0625rem] text-faint">Só quem é admin vê esta troca. Suas permissões não mudam: muda só o que aparece na tela.</p>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
