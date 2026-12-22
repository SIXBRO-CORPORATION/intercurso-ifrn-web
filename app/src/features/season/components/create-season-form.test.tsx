import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CreateSeasonForm } from "./create-season-form"

const push = vi.fn()
const mutate = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }))
vi.mock("@/features/modality", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/modality")>()),
  useAllModalities: () => ({
    isPending: false,
    isError: false,
    data: [
      { modality_id: "m1", name: "Futsal", active: true, gender_mode: "MIXED", min_members: 5, max_members: 10, min_male_members: 2, min_female_members: 2 },
      { modality_id: "m2", name: "Xadrez", active: false, gender_mode: "MALE", min_members: 1, max_members: 1 },
    ],
  }),
}))
const seasons = vi.hoisted(() => ({ list: [] as unknown[], detail: undefined as unknown }))
vi.mock("../hooks/use-seasons", () => ({
  useCreateSeason: () => ({ mutate, isPending: false, isError: false }),
  useSeasons: () => ({ isPending: false, isError: false, data: seasons.list }),
  useSeason: () => ({ isPending: false, isError: false, data: seasons.detail }),
}))

const local = (days: number) => {
  const date = new Date(Date.now() + days * 86_400_000)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

describe("CreateSeasonForm", () => {
  beforeEach(() => {
    push.mockReset()
    mutate.mockReset()
    seasons.list = []
    seasons.detail = undefined
  })

  it("mostra só modalidades ativas e bloqueia envio inválido", async () => {
    render(<CreateSeasonForm />)
    expect(screen.queryByText("Xadrez")).toBeNull()
    await userEvent.click(screen.getByRole("button", { name: "Criar como rascunho" }))
    expect(await screen.findByText("Informe o nome da temporada.")).toBeTruthy()
    expect(screen.getByText("Selecione ao menos uma modalidade.")).toBeTruthy()
    expect(mutate).not.toHaveBeenCalled()
  })

  it("envia com abertura imediata e redireciona ao detalhe", async () => {
    mutate.mockImplementation((_values, options) => options.onSuccess({ season_id: "s9" }))
    render(<CreateSeasonForm />)
    await userEvent.type(screen.getByLabelText(/Nome/), "Intercurso 2027")
    expect(screen.getByText("5 a 10, misto, mín. 2 de cada")).toBeTruthy()
    await userEvent.click(screen.getByLabelText(/Futsal/))
    expect(screen.getByText("1 modalidade")).toBeTruthy()
    await userEvent.click(screen.getByRole("switch", { name: /Abrir as inscrições assim que criar/ }))
    expect(screen.queryByLabelText(/Inscrições abrem/)).toBeNull()
    await userEvent.type(screen.getByLabelText(/Fecham/), local(10))
    await userEvent.click(screen.getByRole("button", { name: "Criar e abrir inscrições" }))

    expect(mutate.mock.calls[0][0]).toMatchObject({ name: "Intercurso 2027", modality_ids: ["m1"], open_immediately: true, rules_document: null })
    expect(push).toHaveBeenCalledWith("/temporadas/s9")
  })

  it("copia a temporada anterior e deixa começar do zero", async () => {
    const year = new Date().getFullYear() + 1
    const previous = { season_id: "s0", name: `Intercurso ${year - 1}`, year: year - 1, modality_ids: ["m1", "m2"], registration_start_date: null, registration_end_date: null }
    seasons.list = [previous]
    seasons.detail = previous
    render(<CreateSeasonForm />)
    expect(screen.getByText(`Intercurso ${year - 1}`, { selector: "b" })).toBeTruthy()
    expect((screen.getByLabelText(/Nome/) as HTMLInputElement).value).toBe(`Intercurso ${year}`)
    expect((screen.getByLabelText(/Ano/) as HTMLInputElement).value).toBe(String(year))
    expect(screen.getByText("1 modalidade")).toBeTruthy() // a inativa não é copiada

    await userEvent.click(screen.getByRole("button", { name: "Começar do zero" }))
    expect((screen.getByLabelText(/Nome/) as HTMLInputElement).value).toBe("")
    expect(screen.getByText("0 modalidades")).toBeTruthy()
  })

  it("recusa regulamento em formato inválido", async () => {
    render(<CreateSeasonForm />)
    const input = screen.getByLabelText("Regulamento")
    await userEvent.upload(input, new File(["x"], "r.png", { type: "image/png" }), { applyAccept: false })
    expect(screen.getByText("Envie o regulamento em PDF ou DOCX.")).toBeTruthy()
  })
})
