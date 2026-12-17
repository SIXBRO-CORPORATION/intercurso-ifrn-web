import * as React from "react"
import { cn } from "@/lib/utils"

function Empty({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="empty"
            className={cn("flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl bg-card px-6 py-16 text-center text-balance", className)}
            {...props}
        />
    )
}

function EmptyTitle({ className, ...props }: React.ComponentProps<"div">) {
    return <div data-slot="empty-title" className={cn("type-h2", className)} {...props} />
}

function EmptyDescription({ className, ...props }: React.ComponentProps<"p">) {
    return <p data-slot="empty-description" className={cn("max-w-md text-muted-foreground", className)} {...props} />
}

export { Empty, EmptyTitle, EmptyDescription }
