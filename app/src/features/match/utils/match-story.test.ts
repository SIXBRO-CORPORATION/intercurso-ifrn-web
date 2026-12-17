import { describe, expect, it } from "vitest"
import { makeMatch } from "@/tests/match-fixtures"
import { matchStory, periodFraction, periodName } from "./match-story"

const event = (n: number, event_type: string, team_id?: string, clock_seconds = n * 60) => ({
  event_id: `e${n}`,
  event_type,
  clock_seconds,
  team_id,
  created_at: `2026-12-12T14:${String(n).padStart(2, "0")}:00`,
})

function futsal(score: [number, number]) {
  const match = makeMatch({
    score,
    setsWon: null,
    // Fora de ordem de propósito: a API devolve do mais recente para o mais antigo.
    timeline: [event(5, "GOAL", "t1"), event(4, "PERIOD_START"), event(3, "PERIOD_END"), event(2, "GOAL", "t2"), event(1, "GOAL", "t1"), event(0, "MATCH_STARTED")],
  })
  return { ...match, modality_configuration: { num_periods: 2, period_duration_minutes: 20 } }
}

const labels = (match: Parameters<typeof matchStory>[0]) => matchStory(match).story.map((row) => row.label)

describe("matchStory", () => {
  it("ordena os lances e soma o placar por tempo", () => {
    expect(labels(futsal([2, 1]))).toEqual(["Início do jogo", "Gol, 1 x 0", "Gol, 1 x 1", "Intervalo, 1 x 1", "2º tempo", "Gol, 2 x 1"])
    expect(matchStory(futsal([2, 1])).periods).toEqual([
      { number: 1, start: 0, score: [1, 1], closed: true },
      { number: 2, start: 240, score: [1, 0], closed: false },
    ])
  })

  it("não mostra placar parcial quando a soma não bate com o oficial", () => {
    expect(labels(futsal([3, 1]))).toContain("Gol")
    expect(matchStory(futsal([3, 1])).reliable).toBe(false)
  })

  it("no vôlei zera a cada set e marca o set atual", () => {
    const match = makeMatch({
      score: [1, 0],
      setsWon: [0, 1],
      sets: [{ set_number: 1, team1_points: 0, team2_points: 1 }],
      timeline: [event(0, "MATCH_STARTED"), event(1, "POINT", "t2"), event(2, "SET_END"), event(3, "POINT", "t1")],
    })
    expect(labels(match)).toEqual(["Início do jogo", "Ponto, 0 x 1", "1º set, 0 x 1", "Ponto, 1 x 0", "2º set"])
  })

  it("nomeia os períodos e limita a posição na linha do jogo", () => {
    expect([periodName(2, 2), periodName(3, 4)]).toEqual(["2º tempo", "3º período"])
    expect([periodFraction(600, 0, 20), periodFraction(1500, 0, 20), periodFraction(0, 60, 20)]).toEqual([0.5, 1, 0])
  })
})
