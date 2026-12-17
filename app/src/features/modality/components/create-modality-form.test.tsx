import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError, type AxiosResponse } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CreateModalityForm } from "./create-modality-form"

const push = vi.hoisted(() => vi.fn())
const createModality = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }))
vi.mock("../repositories/modality-repository", () => ({ createModality }))

const renderForm = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <CreateModalityForm />
    </QueryClientProvider>,
  )

async function fillBasics(name = "Futsal") {
  await userEvent.type(screen.getByLabelText(/^Nome/), name)
  await userEvent.type(screen.getByLabelText("Mínimo de integrantes"), "5")
  await userEvent.type(screen.getByLabelText("Máximo de integrantes"), "10")
  await userEvent.type(screen.getByLabelText("Minutos de cada tempo"), "20")
}

beforeEach(() => {
  createModality.mockReset()
  push.mockReset()
})

describe("CreateModalityForm", () => {
  it("valida antes de enviar e não chama o backend", async () => {
    renderForm()
    await userEvent.click(screen.getByRole("button", { name: "Criar modalidade" }))
    expect(await screen.findByText("Informe o nome da modalidade.")).toBeTruthy()
    expect(createModality).not.toHaveBeenCalled()
  })

  it("cadastra e volta para a lista administrativa", async () => {
    createModality.mockResolvedValue({})
    renderForm()
    await fillBasics()
    await userEvent.click(screen.getByRole("button", { name: "Criar modalidade" }))
    await waitFor(() => expect(createModality.mock.calls[0]?.[0]).toMatchObject({ name: "Futsal", min_members: 5, max_members: 10, gender_mode: "MALE", num_periods: 2, period_durations_minutes: 20, score_type: "GOALS" }))
    expect(createModality.mock.calls[0][0]).not.toHaveProperty("sets_to_win")
    await waitFor(() => expect(push).toHaveBeenCalledWith("/modalidades/gerenciar"))
  })

  it("mostra a regra como o aluno vai ler e ajusta os tempos", async () => {
    renderForm()
    await fillBasics("Futsal feminino")
    await userEvent.click(screen.getByLabelText("Feminino"))
    expect(screen.getByText('"Futsal feminino: 5 a 10 atletas, só mulheres, 2 tempos de 20 minutos."')).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Aumentar tempos" }))
    expect(screen.getByText(/3 tempos de 20 minutos/)).toBeTruthy()
  })

  it("mostra as cotas só no misto e a configuração de vôlei só em sets", async () => {
    renderForm()
    expect(screen.queryByLabelText("Mínimo de homens")).toBeNull()
    expect(screen.queryByLabelText("Sets para vencer")).toBeNull()
    await userEvent.click(screen.getByLabelText("Misto"))
    expect(screen.getByLabelText("Mínimo de homens")).toBeTruthy()
    await userEvent.click(screen.getByLabelText("Sets"))
    expect(screen.getByLabelText("Sets para vencer")).toBeTruthy()
    expect(screen.getByLabelText("Pontos por set")).toBeTruthy()
  })

  it("exige os campos de vôlei e envia a configuração de sets", async () => {
    createModality.mockResolvedValue({})
    renderForm()
    await fillBasics("Vôlei")
    await userEvent.click(screen.getByLabelText("Sets"))
    await userEvent.click(screen.getByRole("button", { name: "Criar modalidade" }))
    expect(await screen.findByText("Informe os sets para vencer.")).toBeTruthy()
    await userEvent.type(screen.getByLabelText("Pontos por set"), "25")
    await userEvent.type(screen.getByLabelText("Pontos do set final"), "15")
    await userEvent.type(screen.getByLabelText("Sets para vencer"), "3")
    await userEvent.click(screen.getByRole("button", { name: "Criar modalidade" }))
    await waitFor(() => expect(createModality.mock.calls[0]?.[0]).toMatchObject({ score_type: "SETS", points_per_set: 25, final_set_points: 15, sets_to_win: 3 }))
  })

  it("mostra o erro de nome duplicado no campo e não sai da tela", async () => {
    const duplicated = "Já existe uma modalidade cadastrada com esse nome"
    createModality.mockRejectedValue(new AxiosError("x", "E", undefined, undefined, { status: 400, data: { error: duplicated, data: { name: duplicated } } } as AxiosResponse))
    renderForm()
    await fillBasics()
    await userEvent.click(screen.getByRole("button", { name: "Criar modalidade" }))
    expect((await screen.findAllByText(duplicated)).length).toBeGreaterThan(0)
    expect(push).not.toHaveBeenCalled()
  })
})
