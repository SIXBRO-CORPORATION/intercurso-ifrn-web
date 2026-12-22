import { createLucideIcon } from "lucide-react"

/** Ícones do menu lateral, com o traço exato do design. */
const icon = (name: string, ...paths: string[]) => createLucideIcon(name, paths.map((d, i) => ["path", { d, key: String(i) }]))
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`

export const HomeIcon = icon("nav-home", "M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z")
export const GamesIcon = icon("nav-games", "M6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-10A2.5 2.5 0 0 1 6.5 5z", "M4 9.5h16M8.5 3v4M15.5 3v4M8 13h2M12 13h2M16 13h0.01M8 16.5h2M12 16.5h2")
export const TableIcon = icon("nav-table", "M9 20V9.5h6V20M3.5 20v-6h5.5M15 20v-9.5h5.5V20M3 20h18")
export const ActivityIcon = icon("nav-activity", "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4")
export const YouIcon = icon("nav-you", circle(12, 8.5, 3.8), "M4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5")
export const TodayIcon = icon("nav-today", "M5.5 21V4M5.5 4.5h11l-2 3.5 2 3.5h-11")
export const RegistrationsIcon = icon("nav-registrations", "M6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11A2.5 2.5 0 0 1 6.5 4z", "M8 9l1.5 1.5L12 8M8 15l1.5 1.5L12 14M14.5 9.5H17M14.5 15.5H17")
export const BracketsIcon = icon("nav-brackets", "M4 6h5v5H4zM4 13h5v5H4zM9 8.5h3v8H9M12 12.5h3M15 10h5v5h-5z")
export const SeasonIcon = icon("nav-season", "M6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-10A2.5 2.5 0 0 1 6.5 5z", "M4 9.5h16M8.5 3v4M15.5 3v4")
export const ModalitiesIcon = icon("nav-modalities", circle(12, 12, 8.5), "M12 7.5l3.5 2.5-1.3 4h-4.4L8.5 10zM12 3.5v4M15.5 10l4.3-1.3M14.2 14l2.6 3.6M9.8 14l-2.6 3.6M8.5 10 4.2 8.7")
export const ViewIcon = icon("nav-view", "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z", circle(12, 12, 3))
