import { LoaderCircle } from "lucide-react"

export function AuthStatusScreen({ title, message }: { title: string; message: string }) {
    return (
        <div role="status" className="flex min-h-svh flex-col items-center justify-center gap-2 p-6 text-center">
            <span className="mb-2 grid size-16 place-items-center rounded-full bg-card">
                <LoaderCircle className="size-7 motion-safe:animate-spin" aria-hidden />
            </span>
            <p className="type-title">{title}</p>
            <p className="text-muted-foreground">{message}</p>
        </div>
    )
}
