import { describe, expect, it } from "vitest"
import type { BracketDetail, BracketMatch } from "../schemas/bracket-schema"
import { campaign, drawnTies, elimination, knockoutTree, podium, qualification } from "./bracket-standing"

const team = (team_id: string, best_position: number, worst_position: number) =>
  ({ team_id, team_name: team_id.toUpperCase(), points: 0, wins: 0, draws: 0, losses: 0, goals_for: 0, goals_against: 0, goals_difference: 0, best_position, worst_position })

const match = (match_id: string, fields: Partial<BracketMatch> = {}): BracketMatch => ({
  match_id,
  bracket_id: "b1",
  match_type: "SEMIFINAL",
  match_category: "KNOCKOUT",
  status: "SCHEDULED",
  round_name: "Semifinal",
  round_order: 1,
  ...fields,
})

const played = (id: string, a: string, b: string, scoreA: number, scoreB: number, fields: Partial<BracketMatch> = {}) =>
  match(id, { status: "FINISHED", team1_id: a, team1_name: a.toUpperCase(), team2_id: b, team2_name: b.toUpperCase(), team1_score: scoreA, team2_score: scoreB, winner_id: scoreA > scoreB ? a : b, ...fields })

const bracket = (fields: Partial<BracketDetail>): BracketDetail => ({
  bracket_id: "b1",
  season_id: "s1",
  modality_id: "m1",
  format: "GROUP_STAGE_KNOCKOUT",
  status: "ACTIVE",
  total_matches: 0,
  started_matches: 0,
  finished_matches: 0,
  available_actions: [],
  classified_per_group: 2,
  groups: [],
  matches: [],
  ...fields,
})

const groupGame = match("g3", { match_category: "GROUP", match_type: "GROUP", group_name: "Grupo A", team1_id: "c", team2_id: "d", round_order: null })
const groups = [{ group_id: "g", name: "Grupo A", teams: [team("a", 1, 1), team("c", 2, 3), team("d", 2, 3), team("e", 4, 4)] }]

describe("qualification", () => {
  it("separa vagas garantidas das em disputa e lista os jogos que decidem", () => {
    const result = qualification(bracket({ groups, matches: [groupGame, match("s1")] }))!

    expect(result).toMatchObject({ decided: 1, total: 2 })
    expect(result.slots).toEqual([
      { key: "a", names: "A", detail: "1º do Grupo A, garantida", guaranteed: true, teamIds: ["a"] },
      { key: "g-open", names: "C ou D", detail: "1 vaga do Grupo A em disputa", guaranteed: false, teamIds: ["c", "d"] },
    ])
    expect(result.pending).toEqual([groupGame])
  })

  it("escreve a faixa inteira quando há mais de duas posições possíveis", () => {
    const wide = [{ ...groups[0], teams: [team("a", 1, 3)] }]

    expect(qualification(bracket({ groups: wide, classified_per_group: 3 }))!.slots[0].detail).toBe("entre 1º e 3º do Grupo A, garantida")
  })

  it("some depois do sorteio, sem grupos ou sem os dados do backend", () => {
    expect(qualification(bracket({ groups, matches: [match("s1", { team1_id: "a" })] }))).toBeNull()
    expect(qualification(bracket({}))).toBeNull()
    expect(qualification(bracket({ groups: [{ ...groups[0], teams: [{ ...groups[0].teams[0], worst_position: null }] }] }))).toBeNull()
  })
})

describe("drawnTies", () => {
  const ties = [match("s1", { team1_id: "a", team2_id: "c" }), match("s2", { team1_id: "d", team2_id: "e" })]

  it("devolve os confrontos sorteados da primeira rodada", () => {
    const final = match("f", { match_type: "FINAL", round_order: 2 })
    const matches = [...ties.map((tie) => ({ ...tie, next_match_id: "f" })), final]

    expect(drawnTies(bracket({ groups, matches })).map((tie) => tie.match_id)).toEqual(["s1", "s2"])
  })

  it("não revela depois que o mata-mata começou", () => {
    expect(drawnTies(bracket({ groups, matches: [{ ...ties[0], status: "IN_PROGRESS" }] }))).toEqual([])
    expect(drawnTies(bracket({ format: "KNOCKOUT", matches: ties }))).toEqual([])
  })
})

describe("campaign", () => {
  it("conta os jogos encerrados da equipe na visão dela, grupos antes do mata-mata", () => {
    const matches = [
      played("s1", "b", "a", 1, 3),
      played("g1", "a", "c", 2, 2, { match_category: "GROUP", group_name: "Grupo A", winner_id: null, round_order: null }),
      match("f", { team1_id: "a" }),
    ]

    const result = campaign(bracket({ matches }), "a")

    expect(result.games.map((game) => [game.stage, game.opponent, game.score])).toEqual([
      ["Grupo A", "C", "2 x 2"],
      ["Semifinal", "B", "3 x 1"],
    ])
    expect(result).toMatchObject({ wins: 1, scored: 5, conceded: 3 })
  })

  it("não conta a vaga direta como jogo", () => {
    const bye = match("q1", { status: "FINISHED", team1_id: "a", winner_id: "a" })

    expect(campaign(bracket({ matches: [bye] }), "a")).toMatchObject({ games: [], wins: 0 })
  })
})

describe("elimination", () => {
  it("diz a fase em que parou e aponta a disputa de 3º lugar", () => {
    const third = match("t", { match_type: "THIRD_PLACE", round_name: "Disputa de 3º lugar", team1_id: "a", team2_id: "d" })
    const result = elimination(bracket({ matches: [played("s1", "a", "b", 18, 19), third] }), "a")

    expect(result).toMatchObject({ stage: "Semifinal", loss: { score: "18 x 19", opponent: "B" } })
    expect(result?.third?.match_id).toBe("t")
  })

  it("cobre quem não passou dos grupos e ignora quem segue vivo", () => {
    expect(elimination(bracket({ groups }), "e")).toMatchObject({ stage: "Fase de grupos", loss: null, third: null })
    expect(elimination(bracket({ groups }), "c")).toBeNull()
    expect(elimination(bracket({ matches: [played("s1", "a", "b", 2, 0)] }), "a")).toBeNull()
  })
})

describe("podium", () => {
  it("sai da final e da disputa de 3º lugar", () => {
    const matches = [played("f", "a", "b", 21, 19, { match_type: "FINAL" }), played("t", "c", "d", 1, 0, { match_type: "THIRD_PLACE" })]

    expect(podium(bracket({ matches }))?.map((entry) => entry.id)).toEqual(["a", "b", "c"])
  })

  it("em pontos corridos sai da classificação quando todos os jogos terminam", () => {
    const done = played("g1", "a", "c", 1, 0, { match_category: "GROUP" })

    expect(podium(bracket({ format: "ROUND_ROBIN", groups, matches: [done] }))?.map((entry) => entry.id)).toEqual(["a", "c", "d"])
    expect(podium(bracket({ format: "ROUND_ROBIN", groups, matches: [done, groupGame] }))).toBeNull()
    expect(podium(bracket({ format: "ROUND_ROBIN", groups }))).toBeNull()
  })
})

describe("knockoutTree", () => {
  it("liga cada confronto aos que o alimentam, inclusive com vaga direta", () => {
    const matches = [
      match("q1", { next_match_id: "s1" }),
      match("s1", { next_match_id: "f" }),
      match("s2", { next_match_id: "f" }),
      match("f", { match_type: "FINAL" }),
      match("t", { match_type: "THIRD_PLACE" }),
    ]

    const [root, ...rest] = knockoutTree(matches)!

    expect(rest).toEqual([])
    expect(root.match.match_id).toBe("f")
    expect(root.feeders.map((node) => [node.match.match_id, node.feeders.length])).toEqual([["s1", 1], ["s2", 0]])
  })

  it("não monta a árvore sem next_match_id", () => {
    expect(knockoutTree([match("s1"), match("f")])).toBeNull()
  })
})
