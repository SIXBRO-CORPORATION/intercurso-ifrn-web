import Image from "next/image"
import logo from "@/assets/logo-intercurso_branca.png"
import { cn } from "@/lib/utils"
import { membersInsideLabel } from "../utils/create-team"

// A fileira de vagas cabe na largura da arte até aqui.
const MAX_SLOTS = 7

function initials(name: string | undefined) {
    const words = name?.trim().split(/\s+/) ?? []
    return ((words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0]?.slice(0, 2)) || "?").toUpperCase()
}

type Props = {
    teamName: string
    modalityName: string
    /** Nomes de quem já está dentro, na ordem em que aparecem na arte. */
    memberNames: string[]
    minMembers: number
    deadline: string | null
    /** `compact` é a arte da sala, em 260 px; a cheia é a da página Chamar o time. */
    size?: "full" | "compact"
}

/** Arte do convite: "<time> precisa de você", com as vagas que faltam. Compacta, é a cheia reduzida. */
export function InviteArt({ teamName, modalityName, memberNames, minMembers, deadline, size = "full" }: Props) {
    const missing = Math.max(minMembers - memberNames.length, 0)
    const slots = Math.max(Math.min(missing, MAX_SLOTS - memberNames.length), 0)
    const art = (
        <div
            role="img"
            aria-label={`Arte do convite: ${teamName} precisa de você${missing ? `, faltam ${missing}` : ""}`}
            className={cn(
                "relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[1.625rem] bg-card-yellow p-6 text-background",
                size === "full" ? "w-100 max-w-full" : "w-100 origin-top-left scale-[0.65]",
            )}
        >
            <svg aria-hidden viewBox="0 0 200 250" className="absolute inset-0 size-full">
                <path d="M120 60h80M150 30v90M120 120h80M170 160a40 40 0 0 1 0 80" className="stroke-warning-line" strokeWidth={2} fill="none" />
            </svg>
            <div className="relative flex items-center justify-between">
                <Image src={logo} alt="" width={24} height={41} className="h-10.25 w-auto invert" />
                <span className="rounded-full bg-background px-2.75 py-1 text-xs font-extrabold tracking-[0.08em] text-card-yellow">CONVITE</span>
            </div>
            {missing > 0 && (
                <div aria-hidden className="absolute -inset-x-5 top-[26%] -rotate-5 overflow-hidden bg-background py-1.5 text-sm font-extrabold tracking-[0.06em] whitespace-nowrap text-card-yellow">
                    {Array.from({ length: 8 }, () => `FALTAM ${missing}`).join(" ")}
                </div>
            )}
            <div className="relative flex flex-col gap-2.75">
                <span className="type-small font-extrabold tracking-[0.08em] uppercase">{modalityName}</span>
                <span className="text-5xl leading-[2.875rem] font-extrabold tracking-[-0.03em] wrap-break-word">
                    {teamName} precisa de <span className="underline decoration-4 underline-offset-4">você.</span>
                </span>
                <span aria-hidden className="flex items-center">
                    {memberNames.slice(0, MAX_SLOTS).map((name, index) => (
                        <span
                            key={`${name}-${index}`}
                            className={cn("grid size-9.25 place-items-center rounded-full border-2 border-card-yellow bg-background text-xs font-extrabold text-card-yellow", index && "-ml-1.5")}
                        >
                            {initials(name)}
                        </span>
                    ))}
                    {Array.from({ length: slots }, (_, index) => (
                        <span key={index} className="-ml-1.5 grid size-9.25 place-items-center rounded-full border-2 border-dashed border-background text-[1.0625rem] font-extrabold">
                            +
                        </span>
                    ))}
                </span>
            </div>
            <div className="type-small relative flex justify-between border-t-2 border-background pt-2.75 font-extrabold">
                <span>{membersInsideLabel(memberNames.length, minMembers)}</span>
                {deadline && <span>{deadline}</span>}
            </div>
        </div>
    )
    // A arte compacta é a cheia com `scale`; a caixa reserva o tamanho já reduzido.
    return size === "full" ? art : <div className="h-81.25 w-65">{art}</div>
}
