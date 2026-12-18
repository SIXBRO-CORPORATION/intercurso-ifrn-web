import type { Metadata } from "next"
import { DonationDeskView } from "@/features/team/components/donation-desk-view"

export const metadata: Metadata = { title: "Balcão de doações | Intercurso IFRN" }

export default function BalcaoPage() {
    return <DonationDeskView />
}
