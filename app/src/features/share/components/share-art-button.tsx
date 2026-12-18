"use client"

import { useState, type ReactNode } from "react"
import { ImageIcon } from "lucide-react"
import { Button } from "@/shared/components/ui/button"
import type { Art } from "../utils/draw-art"
import { ShareDialog } from "./share-dialog"

type Props = { label: string; art: Art; link: string; filename: string; iconOnly?: boolean; children?: ReactNode }

export function ShareArtButton({ label, art, link, filename, iconOnly, children }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button type="button" variant={iconOnly ? "ghost" : "secondary"} size={iconOnly ? "icon" : "sm"} aria-label={label} onClick={() => setOpen(true)}>
        <ImageIcon aria-hidden />
        {!iconOnly && (children ?? label)}
      </Button>
      {open && <ShareDialog art={art} link={link} filename={filename} onClose={() => setOpen(false)} />}
    </>
  )
}
