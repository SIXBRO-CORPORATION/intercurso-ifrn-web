import Image from "next/image"
import logo from "@/assets/logo-intercurso_branca.png"

/** Marca do menu lateral; no menu só com ícones fica apenas o símbolo. */
export function BrandMark({ title = "Intercurso" }: { title?: string }) {
  return (
    <span className="flex items-center gap-3">
      <Image src={logo} alt="" width={32} height={56} className="h-14 w-auto" />
      <span className="hidden min-w-0 flex-col side:flex">
        <span className="text-[1.0625rem] leading-5.5 font-extrabold">{title}</span>
        <span className="type-small font-semibold text-muted-foreground">Pau dos Ferros</span>
      </span>
    </span>
  )
}
