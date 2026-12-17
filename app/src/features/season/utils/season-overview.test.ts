import { describe, expect, it } from "vitest"
import { documentName, getSeasonPhases, getSeasonSubtitle, getTeamsSummary, shortDate, shortDateTime } from "./season-overview"

const dates = { registration_start_date: "2026-12-01T08:00:00", registration_end_date: "2026-12-12T23:59:00" }
const teams = { total_teams_created: 53, total_teams_submitted: 48, total_teams_approved: 42 }

describe("datas curtas", () => {
  it("formata dia e mês e, com hora, o dia da semana", () => {
    expect(shortDate(dates.registration_start_date)).toBe("1 dez")
    expect(shortDateTime(dates.registration_start_date)).toBe("ter, 1 dez, 08:00")
  })

  it("devolve null sem data válida", () => {
    expect(shortDate(null)).toBeNull()
    expect(shortDateTime("x")).toBeNull()
  })
})

describe("getSeasonPhases", () => {
  it("marca as anteriores como feitas e a atual", () => {
    const phases = getSeasonPhases({ status: "REGISTRATION_CLOSED", ...dates })
    expect(phases.map((phase) => phase.state)).toEqual(["done", "done", "current", "next", "next"])
    expect(phases[1].detail).toBe("1 a 12 dez")
    expect(phases[2].detail).toBe("desde 12 dez")
  })

  it("encerrada conta todas como feitas", () => {
    expect(getSeasonPhases({ status: "FINISHED", ...dates }).every((phase) => phase.state === "done")).toBe(true)
  })
})

describe("resumos", () => {
  it("conta equipes em análise e em rascunho", () => {
    expect(getTeamsSummary({ status: "REGISTRATION_OPEN", ...teams })).toBe("6 em análise e 5 ainda em rascunho.")
    expect(getTeamsSummary({ status: "REGISTRATION_CLOSED", ...teams })).toBe("42 aprovadas, 6 em análise, 5 ficaram em rascunho.")
  })

  it("monta o subtítulo conforme a fase", () => {
    expect(getSeasonSubtitle({ status: "DRAFT", year: 2026, ...dates }, 5)).toBe("2026, 5 modalidades. Só os monitores veem o rascunho.")
    expect(getSeasonSubtitle({ status: "REGISTRATION_OPEN", year: 2026, ...dates }, 1)).toBe("2026, 1 modalidade. Fecham sozinhas em sáb, 12 dez, 23:59.")
  })

  it("tira o nome do arquivo da URL", () => {
    expect(documentName("https://x/media/regulamento%202026.pdf?sig=1")).toBe("regulamento 2026.pdf")
  })
})
