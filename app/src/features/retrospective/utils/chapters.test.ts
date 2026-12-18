import { describe, expect, it } from "vitest"
import { badgeName, chapters } from "./chapters"

const campus = { season: { id: "s1", name: "Intercurso 2026", year: 2026 }, matches: 42, points: 318, viewers: 612, champions: [{ modality: "Handebol", team_id: "t1", team: "Química", score: "21 x 19", opponent: "Edificações" }], courses: [] }
const athlete = {
  name: "Ana", team_id: "t1", team: "Química", modality: "Handebol", matches: [{ match_id: "m1", opponent: "Edificações", score: "21 x 19", won: true, goals: 3 }],
  goals: 14, wins: 5, titles: 1, style: "DECISIVE" as const, moment: { match_id: "m1", title: "Química 21 x 19 Edificações", minute: 19, viewers: 394 }, goat: true,
  ranking: { position: 1, total: 98, points: 84, gap: 0, around: [{ position: 1, name: "Ana", points: 84, me: true }] },
}
const supporter = { watched: 23, finals_watched: 4, finals: 5, course: "Informática" }

describe("chapters", () => {
  it("conta a história de quem jogou", () => {
    const ids = chapters(campus, { athlete, supporter }, "FEMALE").map((c) => c.id)
    expect(ids).toEqual(["opening", "games", "goals", "moment", "style", "champions", "ranking", "goat", "summary"])
  })

  it("conta a torcida de quem não jogou", () => {
    const list = chapters(campus, { athlete: null, supporter, style: null }, "MALE")
    expect(list.map((c) => c.id)).toEqual(["opening", "crowd", "champions", "campus", "summary"])
    expect(list[1].big).toBe("23")
  })

  it("não inventa minuto em jogo sem relógio", () => {
    const list = chapters(campus, { athlete: { ...athlete, moment: { ...athlete.moment, minute: 0 } }, supporter }, "FEMALE")
    const moment = list.find((c) => c.id === "moment")!
    expect(moment.big).toBeUndefined()
    expect(JSON.stringify(moment)).not.toContain("0'")
  })

  it("chama de gols e pontos o total do resumo", () => {
    const summary = chapters(campus, { athlete, supporter }, "FEMALE").at(-1)!
    expect(summary.lines).toContain("14 gols e pontos")
  })

  it("segue o gênero do SUAP nos nomes", () => {
    expect(badgeName("DECISIVE", "FEMALE")).toBe("A Decisiva")
    expect(badgeName("DECISIVE", "MALE")).toBe("O Decisivo")
  })
})
