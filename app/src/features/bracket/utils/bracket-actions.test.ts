import { describe, expect, it } from "vitest"
import type { BracketDetail, BracketMatch } from "../schemas/bracket-schema"
import { knockoutDrawBlockReason, matchChangeBlockReason, resortBlockReason } from "./bracket-actions"

const match: BracketMatch = {
  match_id: "x1",
  bracket_id: "b1",
  match_type: "FINAL",
  match_category: "KNOCKOUT",
  status: "SCHEDULED",
}

const bracket: BracketDetail = {
  bracket_id: "b1",
  season_id: "s1",
  modality_id: "m1",
  format: "GROUP_STAGE_KNOCKOUT",
  status: "ACTIVE",
  total_matches: 1,
  started_matches: 0,
  finished_matches: 0,
  available_actions: [],
  groups: [],
  matches: [],
}

describe("resortBlockReason", () => {
  it("libera quando o backend oferece a ação", () => {
    expect(resortBlockReason({ ...bracket, available_actions: ["resort"] })).toBeNull()
  })

  it("explica chaveamento finalizado e partidas iniciadas", () => {
    expect(resortBlockReason({ ...bracket, status: "FINISHED", started_matches: 1 })).toBe("Chaveamentos finalizados não podem ser alterados.")
    expect(resortBlockReason({ ...bracket, started_matches: 1 })).toBe("Não é possível re-sortear: já existem partidas iniciadas ou finalizadas neste chaveamento.")
  })

  it("não libera sem a ação, mesmo sem motivo conhecido", () => {
    expect(resortBlockReason(bracket)).toBe("Este chaveamento não pode ser re-sorteado.")
  })
})

describe("knockoutDrawBlockReason", () => {
  it("libera quando o backend oferece a ação", () => {
    expect(knockoutDrawBlockReason({ ...bracket, available_actions: ["draw_knockout"] })).toBeNull()
  })

  it("explica cada bloqueio na ordem do backend", () => {
    const group = { ...match, match_category: "GROUP" }
    expect(knockoutDrawBlockReason({ ...bracket, status: "FINISHED" })).toBe("Chaveamentos finalizados não podem ser alterados.")
    expect(knockoutDrawBlockReason({ ...bracket, format: "KNOCKOUT" })).toBe("Este chaveamento não possui fase de grupos para sortear o mata-mata.")
    expect(knockoutDrawBlockReason({ ...bracket, matches: [group, group] })).toBe("A fase de grupos ainda não foi concluída. Partidas de grupo pendentes: 2.")
    expect(knockoutDrawBlockReason({ ...bracket, matches: [{ ...match, team1_id: "t1" }] })).toBe("O mata-mata deste chaveamento já foi sorteado.")
    expect(knockoutDrawBlockReason(bracket)).toBe("Não há partidas de mata-mata para receber os classificados.")
  })
})

describe("matchChangeBlockReason", () => {
  it("só libera partida agendada", () => {
    expect(matchChangeBlockReason(match)).toBeNull()
    for (const status of ["IN_PROGRESS", "FINISHED"] as const)
      expect(matchChangeBlockReason({ status })).toBe("Somente partidas agendadas podem ser editadas ou excluídas.")
  })
})
