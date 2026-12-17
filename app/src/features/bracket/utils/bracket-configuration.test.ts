import { describe, expect, it } from "vitest"
import { diffConfiguration } from "./bracket-configuration"
import { bracketTeams, toMatchChange } from "./bracket-matches"

describe("diffConfiguration", () => {
  const suggested = { num_groups: 2, classified_per_group: 2, has_third_place: true }
  it("sem mudança deixa a sugestão do backend valer", () => {
    expect(diffConfiguration(suggested, {})).toBeUndefined()
    expect(diffConfiguration(suggested, { num_groups: 2 })).toBeUndefined()
  })
  it("envia a configuração completa quando algo muda", () => {
    expect(diffConfiguration(suggested, { has_third_place: false })).toEqual({ num_groups: 2, classified_per_group: 2, has_third_place: false })
  })
})

describe("bracketTeams", () => {
  it("junta equipes dos grupos e das partidas, sem repetir, em ordem alfabética", () => {
    const bracket = {
      groups: [{ group_id: "g", name: "A", teams: [{ team_id: "t2", team_name: "Beta" }, { team_id: "t1", team_name: "Alfa" }] }],
      matches: [{ team1_id: "t1", team1_name: "Alfa", team2_id: "t3", team2_name: "Gama" }],
    } as never
    expect(bracketTeams(bracket)).toEqual([{ id: "t1", name: "Alfa" }, { id: "t2", name: "Beta" }, { id: "t3", name: "Gama" }])
  })
})

describe("toMatchChange", () => {
  const match = { team1_id: "t1", team2_id: "t2", scheduled_date: "2026-03-01T12:00:00Z" }
  const same = { team1Id: "t1", team2Id: "t2", scheduledDate: "2026-03-01T09:00", location: "" }
  it("é undefined sem mudança e só envia o que mudou", () => {
    expect(toMatchChange(match, same, "2026-03-01T09:00")).toBeUndefined()
    expect(toMatchChange(match, { ...same, team2Id: "t3", location: " Ginásio " }, "2026-03-01T09:00")).toEqual({ team1Id: undefined, team2Id: "t3", scheduledDate: undefined, location: "Ginásio" })
  })
  it("converte a nova data local para ISO", () => {
    const change = toMatchChange(match, { ...same, scheduledDate: "2026-03-02T10:00" }, "2026-03-01T09:00")
    expect(change?.scheduledDate).toBe(new Date("2026-03-02T10:00").toISOString())
  })
})
