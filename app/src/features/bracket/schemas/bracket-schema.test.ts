import { describe, expect, it } from "vitest"
import { bracketMatchDeletedResponseSchema, bracketMatchUpdatedResponseSchema, bracketCreatedResponseSchema, bracketDetailResponseSchema, bracketListResponseSchema, bracketMatchListResponseSchema, bracketPreviewResponseSchema } from "./bracket-schema"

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

const preview = {
  modality_id: "m1",
  format: "GROUP_STAGE_KNOCKOUT",
  team_count: 8,
  byes_estimated: 0,
  suggested_configuration: { num_groups: 2, classified_per_group: 2, group_sizes: [4, 4] },
  total_matches_estimated: 15,
  matches_by_round: [12, 2, 1],
}
const created = {
  bracket_id: "b1",
  season_id: "s1",
  modality_id: "m1",
  format: "KNOCKOUT",
  configuration: {},
  status: "ACTIVE",
  teams_count: 5,
  groups_created: 0,
  matches_created: 7,
  byes_created: 3,
  season_transitioned_to_in_progress: true,
}

describe("bracketPreviewResponseSchema", () => {
  it("aceita a sugestão real do backend", () => {
    const data = bracketPreviewResponseSchema.parse({ data: preview }).data
    expect(data.team_count).toBe(8)
    expect(data.suggested_configuration.num_groups).toBe(2)
    expect(data.total_matches_estimated).toBe(15)
    expect(data.matches_by_round).toEqual([12, 2, 1])
  })

  it("rejeita resposta sem contagem de equipes", () => {
    expect(() => bracketPreviewResponseSchema.parse({ data: { ...preview, team_count: undefined } })).toThrow()
  })
})

describe("bracketCreatedResponseSchema", () => {
  it("aceita o bracket criado, com formato e status como chaves do enum", () => {
    const data = bracketCreatedResponseSchema.parse({ data: created, message: "ok" }).data
    expect(data.bracket_id).toBe("b1")
    expect(data.season_transitioned_to_in_progress).toBe(true)
  })

  it("rejeita formato ou status fora do enum", () => {
    expect(() => bracketCreatedResponseSchema.parse({ data: { ...created, format: "Mata-Mata" } })).toThrow()
    expect(() => bracketCreatedResponseSchema.parse({ data: { ...created, status: "Ativo" } })).toThrow()
  })

  it("rejeita resposta sem id do bracket", () => {
    expect(() => bracketCreatedResponseSchema.parse({ data: { ...created, bracket_id: undefined } })).toThrow()
  })
})

describe("respostas de ajuste de confronto", () => {
  const match = { match_id: "x1", bracket_id: "b1", team1_id: null, team2_id: null, scheduled_date: null, status: "SCHEDULED", match_type: "FINAL", match_category: "KNOCKOUT" }

  it("aceita a partida sem equipes e sem data", () => {
    expect(bracketMatchUpdatedResponseSchema.parse({ data: match }).data.match_id).toBe("x1")
  })

  it("rejeita status desconhecido e exclusão sem id", () => {
    expect(bracketMatchUpdatedResponseSchema.safeParse({ data: { ...match, status: "CANCELLED" } }).success).toBe(false)
    expect(bracketMatchDeletedResponseSchema.safeParse({ data: {} }).success).toBe(false)
  })
})
