import { href } from "@/core/routes/route-registry"

export const bracketHref = (id: string) => `${href("bracket")}?bracket=${encodeURIComponent(id)}`
