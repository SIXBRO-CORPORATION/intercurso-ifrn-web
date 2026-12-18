import type { Art } from "@/features/share"
import type { BadgeKey, Campus, Mine } from "../schemas/retrospective-schema"

export type Gender = "MALE" | "FEMALE" | null

/** Nomes no feminino e no masculino, seguindo o gênero do SUAP. */
const NAMES: Record<BadgeKey, [string, string]> = {
  GOAT: ["The GOAT", "The GOAT"],
  CHAMPION: ["Campeã", "Campeão"],
  DECISIVE: ["A Decisiva", "O Decisivo"],
  TOP_SCORER: ["A Artilheira", "O Artilheiro"],
  WALL: ["A Muralha", "O Paredão"],
  CONNECTOR: ["A Liga", "A Liga"],
  LOYAL: ["A Fiel", "O Fiel"],
  EVERYWHERE: ["A Onipresente", "O Onipresente"],
  CLOSED_THE_TEAM: ["Fechou o time", "Fechou o time"],
  CROWD: ["Arquibancada", "Arquibancada"],
  VETERAN: ["Veterana", "Veterano"],
  MULTISPORT: ["Multiesportiva", "Multiesportivo"],
}

export const BADGE_HINTS: Record<BadgeKey, string> = {
  GOAT: "Melhor atleta da modalidade na temporada. Só uma por modalidade.",
  CHAMPION: "Levou o título da modalidade.",
  DECISIVE: "Fez o gol que virou uma final.",
  TOP_SCORER: "Mais gols ou pontos da modalidade.",
  WALL: "Time com menos gols sofridos da modalidade.",
  CONNECTOR: "Trouxe 4 ou mais pessoas para o time.",
  LOYAL: "Viu todos os jogos do próprio curso.",
  EVERYWHERE: "Viu jogos de 4 ou mais modalidades.",
  CLOSED_THE_TEAM: "Fechou o time e teve a equipe aprovada.",
  CROWD: "Viu 5 jogos ao vivo na temporada.",
  VETERAN: "Jogou 3 Intercursos.",
  MULTISPORT: "Jogou duas modalidades na mesma temporada.",
}

export const badgeName = (key: BadgeKey, gender: Gender) => NAMES[key][gender === "MALE" ? 1 : 0]

export type Chapter = { id: string; eyebrow: string; title: string; big?: string; text: string; lines?: string[]; art?: Art }

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function chapters(campus: Campus, mine: Mine, gender: Gender): Chapter[] {
  const { athlete, supporter } = mine
  const season = campus.season.name
  const championLines = campus.champions.map((c) => `${c.modality}: ${c.team}${c.score ? `, ${c.score} ${c.opponent}` : ""}`)
  const champions: Chapter = { id: "champions", eyebrow: "O campeonato", title: "As campeãs", text: `Quem levou cada modalidade em ${season}.`, lines: championLines, art: { tone: "cream", tag: season, title: "As campeãs", rows: championLines } }
  const style = athlete ? athlete.style : mine.style
  const styleChapter: Chapter | null = style
    ? { id: "style", eyebrow: "Seu estilo", title: badgeName(style, gender), text: BADGE_HINTS[style], art: { tone: "green", tag: season, title: badgeName(style, gender), subtitle: "Meu estilo" } }
    : null
  const opening = (text: string): Chapter => ({ id: "opening", eyebrow: season, title: "Sua temporada chegou.", text })
  const summary = (stats: string[], subtitle?: string): Chapter => ({ id: "summary", eyebrow: "Fim", title: "O seu resumo", text: "Mostra pro campus.", lines: stats, art: { tone: "green", tag: season, title: "Retrospectiva", subtitle, rows: stats } })

  if (!athlete) {
    const watched = plural(supporter.watched, "jogo ao vivo", "jogos ao vivo")
    return [
      opening("Você não entrou em quadra, mas torceu."),
      { id: "crowd", eyebrow: "Sua torcida", title: "Você viu", big: String(supporter.watched), text: `${watched}, ${supporter.finals_watched} das ${supporter.finals} finais.` },
      ...(styleChapter ? [styleChapter] : []),
      champions,
      { id: "campus", eyebrow: "O campus", title: "Todo mundo junto", big: String(campus.viewers), text: "pessoas acompanharam pelo app.", lines: campus.courses.map((c) => `${c.name}: ${c.views} jogos vistos`) },
      summary([watched, plural(supporter.finals_watched, "final", "finais")], supporter.course ?? undefined),
    ]
  }

  const { ranking, moment } = athlete
  const games = athlete.matches.map((m) => `${m.opponent}: ${m.score}`)
  const stats = [plural(athlete.goals, "gol ou ponto", "gols e pontos"), plural(athlete.wins, "vitória", "vitórias"), plural(athlete.titles, "título", "títulos")]
  const first = ranking.around[0]
  // Vôlei não tem relógio: o minuto vem zerado.
  const minute = moment?.minute ? `${moment.minute}'` : undefined
  return [
    opening(`${athlete.team}, ${athlete.modality}.`),
    { id: "games", eyebrow: "Seus jogos", title: "Você jogou", big: String(athlete.matches.length), text: `${plural(athlete.wins, "vitória", "vitórias")}.`, lines: games },
    { id: "goals", eyebrow: "Seus gols", title: "Você marcou", big: String(athlete.goals), text: "gols e pontos na temporada." },
    ...(moment
      ? [{ id: "moment", eyebrow: "O momento", title: moment.title, big: minute, text: moment.viewers ? plural(moment.viewers, "pessoa viu ao vivo", "pessoas viram ao vivo") + " pelo app." : "O lance mais importante da sua temporada.", art: { tone: "white" as const, tag: season, title: minute ?? "O momento", subtitle: moment.title } }]
      : []),
    ...(styleChapter ? [styleChapter] : []),
    champions,
    { id: "ranking", eyebrow: athlete.modality, title: "Você terminou em", big: `${ranking.position}º`, text: `de ${ranking.total} atletas.${ranking.gap ? ` A ${ranking.gap} pontos da posição acima.` : ""}`, lines: ranking.around.map((r) => `${r.position}. ${r.name}${r.me ? " (você)" : ""}, ${r.points} pts`) },
    {
      id: "goat",
      eyebrow: athlete.modality,
      title: "THE GOAT",
      text: `${first.name}, ${first.points} pts.`,
      art: athlete.goat ? { tone: "black", tag: athlete.modality, title: "THE GOAT", subtitle: athlete.name, rows: [`${ranking.points} pts`, ...stats] } : undefined,
    },
    summary(stats, `${athlete.name}, ${athlete.team}`),
  ]
}
