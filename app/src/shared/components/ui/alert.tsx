import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const alertVariants = cva(
    "relative grid w-full grid-cols-[0_1fr] items-start gap-y-1 rounded-lg px-5 py-4 has-[>svg]:grid-cols-[1.375rem_1fr] has-[>svg]:gap-x-3.5 [&>svg]:size-5.5 [&>svg]:text-current",
    {
        variants: {
            variant: {
                default: "bg-muted text-foreground",
                destructive: "bg-danger-soft text-danger-text *:data-[slot=alert-description]:text-danger-text",
                success: "bg-live-soft text-live *:data-[slot=alert-description]:text-text-secondary",
                warning: "bg-warning-soft text-warning *:data-[slot=alert-description]:text-text-secondary",
            },
        },
        defaultVariants: {
            variant: "default",
        },
    }
)

function Alert({ className, variant, ...props }: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
    return <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
    return <div data-slot="alert-title" className={cn("col-start-2 min-h-5 font-bold", className)} {...props} />
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="alert-description"
            className={cn("type-small col-start-2 grid justify-items-start gap-1 text-text-secondary", className)}
            {...props}
        />
    )
}

export { Alert, AlertTitle, AlertDescription }
