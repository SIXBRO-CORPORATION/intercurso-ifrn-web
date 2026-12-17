export type Sport = "handball" | "football" | "basketball" | "volleyball"

const SPORTS: [prefix: string, sport: Sport][] = [
  ["handebol", "handball"],
  ["basquete", "basketball"],
  ["volei", "volleyball"],
  ["futsal", "football"],
  ["futebol", "football"],
]

/** Esporte pela primeira palavra do nome da modalidade, sem acento; o resto cai no futebol. */
export function modalitySport(name: string): Sport {
  const normalized = name.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  return SPORTS.find(([prefix]) => normalized.startsWith(prefix))?.[1] ?? "football"
}
