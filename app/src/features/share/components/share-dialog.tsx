"use client"

import { useCallback, useRef, useState } from "react"
import { Download, Link2, Share } from "lucide-react"
import { cn } from "@/lib/utils"
import { InlineError } from "@/shared/components/request-states"
import { Button } from "@/shared/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/components/ui/dialog"
import { ART_FORMATS, drawArt, type Art, type ArtColors, type ArtFormat } from "../utils/draw-art"

/** As cores saem dos tokens do tema; o canvas não entende classes. */
function themeColors(): ArtColors {
  const style = getComputedStyle(document.documentElement)
  const token = (name: string) => style.getPropertyValue(name).trim()
  return { black: token("--background"), green: token("--live"), yellow: token("--warning"), cream: token("--cream"), white: token("--foreground") }
}

type Props = { art: Art; /** Caminho da página ligada à arte. */ link: string; filename: string; onClose: () => void }

export function ShareDialog({ art, link, filename, onClose }: Props) {
  const [format, setFormat] = useState<ArtFormat>("story")
  const [message, setMessage] = useState("")
  const [failed, setFailed] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const canShare = typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File([], "a.png", { type: "image/png" })] })
  const formats = (Object.keys(ART_FORMATS) as ArtFormat[]).filter((key) => key !== "score" || art.score)

  // Ref de função: o canvas só existe depois que o diálogo abre, e redesenha quando muda o formato.
  const paint = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      canvasRef.current = canvas
      const ctx = canvas?.getContext("2d")
      if (!canvas || !ctx) return
      canvas.width = ART_FORMATS[format].width
      canvas.height = ART_FORMATS[format].height
      const draw = () => drawArt(ctx, art, format, themeColors(), getComputedStyle(document.body).fontFamily)
      draw()
      // Redesenha quando a fonte termina de carregar.
      void document.fonts?.ready.then(draw)
    },
    [art, format],
  )

  const image = () =>
    new Promise<File>((resolve, reject) =>
      canvasRef.current?.toBlob((blob) => (blob ? resolve(new File([blob], `${filename}.png`, { type: "image/png" })) : reject(new Error("canvas"))), "image/png"),
    )

  async function download() {
    try {
      const url = URL.createObjectURL(await image())
      const anchor = Object.assign(document.createElement("a"), { href: url, download: `${filename}.png` })
      anchor.click()
      URL.revokeObjectURL(url)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  async function share() {
    try {
      await navigator.share({ files: [await image()], url: window.location.origin + link })
    } catch (error) {
      // Fechar a janela de compartilhamento não é falha.
      setFailed((error as Error).name !== "AbortError")
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + link)
      setMessage("Link copiado")
    } catch {
      setFailed(true)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent layout="form">
        <DialogTitle>Compartilhar</DialogTitle>
        <DialogDescription>Prévia real da arte. Muda junto com o formato.</DialogDescription>
        <canvas ref={paint} role="img" aria-label={[art.title, art.subtitle, art.score?.values.join(" x ")].filter(Boolean).join(", ")} className="mx-auto max-h-[45dvh] w-auto max-w-full rounded-lg" />
        <div role="group" aria-label="Formato" className="flex justify-center gap-2">
          {formats.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={format === key}
              onClick={() => setFormat(key)}
              className={cn("h-10 rounded-full bg-muted px-4 font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring", format === key && "bg-primary text-primary-foreground")}
            >
              {ART_FORMATS[key].label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {canShare && (
            <Button onClick={() => void share()}>
              <Share aria-hidden /> Compartilhar
            </Button>
          )}
          <Button variant={canShare ? "secondary" : "default"} onClick={() => void download()}>
            <Download aria-hidden /> Baixar imagem
          </Button>
          <Button variant="ghost" onClick={() => void copy()}>
            <Link2 aria-hidden /> Copiar link
          </Button>
        </div>
        <p role="status" className="type-small text-center">{message}</p>
        {failed && <InlineError>Não foi possível concluir. Tente de novo.</InlineError>}
      </DialogContent>
    </Dialog>
  )
}
