import { describe, expect, it } from "vitest"
import { bracketDetailResponseSchema, bracketListResponseSchema, bracketMatchListResponseSchema } from "./bracket-schema"

const summary = {
  bracket_id: "b1",
  season_id: "s1",
  modality_id: "m1",
  modality_name: "Futsal",
  format: "GROUP_STAGE_KNOCKOUT",
  status: "ACTIVE",
  total_matches: 8,
  started_matches: 1,
  finished_matches: 2,
  available_actions: [],
}
const match = {
  match_id: "x1",
  bracket_id: "b1",
  group_name: null,
  team1_id: "t1",
  team1_name: "Info A",
  team2_id: null,
  team2_name: null,
  scheduled_date: null,
  match_type: "SEMIFINAL",
  match_category: "KNOCKOUT",
  status: "SCHEDULED",
  round_name: "Semifinal",
  round_order: 2,
}
const group = {
  group_id: "g1",
  name: "Grupo A",
  display_order: 1,
  teams: [{ team_id: "t1", team_name: "Info A", points: 3, wins: 1, draws: 0, losses: 0, goals_for: 2, goals_against: 1, goals_difference: 1 }],
}

describe("bracketListResponseSchema", () => {
  it("aceita a lista e data nulo", () => {
    expect(bracketListResponseSchema.parse({ data: [summary] }).data).toHaveLength(1)
    expect(bracketListResponseSchema.parse({ data: null }).data).toBeNull()
  })

  it("rejeita status ou formato desconhecidos", () => {
    expect(() => bracketListResponseSchema.parse({ data: [{ ...summary, status: "OUTRO" }] })).toThrow()
    expect(() => bracketListResponseSchema.parse({ data: [{ ...summary, format: "X" }] })).toThrow()
  })
})

describe("bracketDetailResponseSchema", () => {
  const detail = { ...summary, configuration: {}, classified_per_group: null, groups: [group], matches: [match] }

  it("aceita grupos, classificação nula e confrontos sem time definido", () => {
    const parsed = bracketDetailResponseSchema.parse({ data: detail }).data
    expect(parsed.groups[0].teams[0].points).toBe(3)
    expect(parsed.matches[0].team2_id).toBeNull()
  })

  it("rejeita detalhe sem grupos", () => {
    const withoutGroups = { ...detail, groups: undefined }
    expect(() => bracketDetailResponseSchema.parse({ data: withoutGroups })).toThrow()
  })
})

describe("bracketMatchListResponseSchema", () => {
  it("aceita partidas de grupo sem rodada e rejeita status inválido", () => {
    const groupMatch = { ...match, group_name: "Grupo A", match_category: "GROUP", round_name: null, round_order: null }
    expect(bracketMatchListResponseSchema.parse({ data: [groupMatch] }).data[0].round_name).toBeNull()
    expect(() => bracketMatchListResponseSchema.parse({ data: [{ ...match, status: "X" }] })).toThrow()
  })
})
