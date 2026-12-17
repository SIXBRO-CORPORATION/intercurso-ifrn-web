import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError, type AxiosResponse } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CreateBracketView } from "./create-bracket-view"

const push = vi.hoisted(() => vi.fn())
const repo = vi.hoisted(() => ({ previewBracket: vi.fn(), createBracket: vi.fn(), listBrackets: vi.fn() }))
const useActiveSeason = vi.hoisted(() => vi.fn())
const listModalities = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }))
vi.mock("../repositories/bracket-repository", () => repo)
vi.mock("@/features/season", () => ({ useActiveSeason }))
vi.mock("@/features/modality/repositories/modality-repository", () => ({ listModalities }))

const preview = { modality_id: "m1", format: "GROUP_STAGE_KNOCKOUT", team_count: 8, byes_estimated: 0, total_matches_estimated: 14, matches_by_round: [12, 2], suggested_configuration: { num_groups: 2, classified_per_group: 2, has_third_place: true } }
const business = new AxiosError("x", "ERR_BAD_REQUEST", undefined, undefined, { status: 400, data: { error: "É necessário ao menos 2 times aprovados para criar um chaveamento" } } as AxiosResponse)

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <CreateBracketView />
    </QueryClientProvider>,
  )

async function choose(format = /Grupos e mata-mata/) {
  await userEvent.click(await screen.findByRole("button", { name: "Montar chave" }))
  await userEvent.click(screen.getByRole("radio", { name: format }))
}

beforeEach(() => {
  Object.values(repo).forEach((fn) => fn.mockReset())
  push.mockReset()
  useActiveSeason.mockReturnValue({ isPending: false, isError: false, data: { season_id: "s1", name: "Intercurso 2026" } })
  listModalities.mockResolvedValue([{ modality_id: "m1", name: "Futsal", min_members: 5, max_members: 10 }])
  repo.listBrackets.mockResolvedValue([])
})

describe("CreateBracketView", () => {
  it("sem temporada ativa avisa em vez de mostrar o formulário", () => {
    useActiveSeason.mockReturnValue({ isPending: false, isError: false, data: null })
    renderView()
    expect(screen.getByText("Não há temporada ativa.")).toBeTruthy()
  })

  it("lista as modalidades com a chave existente e volta da escolha de formato", async () => {
    repo.listBrackets.mockResolvedValue([])
    listModalities.mockResolvedValue([
      { modality_id: "m1", name: "Futsal", min_members: 5, max_members: 10 },
      { modality_id: "m2", name: "Vôlei", min_members: 6, max_members: 12 },
    ])
    repo.listBrackets.mockResolvedValue([{ bracket_id: "b1", season_id: "s1", modality_id: "m2", format: "KNOCKOUT", status: "DRAFT", total_matches: 7, started_matches: 0, finished_matches: 0, available_actions: [] }])
    renderView()
    expect(await screen.findByText("Sem chave")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Ver chave" }).getAttribute("href")).toBe("/chaveamento?bracket=b1")
    await userEvent.click(screen.getByRole("button", { name: "Montar chave" }))
    expect(screen.getByRole("heading", { level: 1, name: "Futsal: como vai ser?" })).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Chaves" }))
    expect(screen.getByRole("heading", { level: 1, name: "Chaves" })).toBeTruthy()
  })

  it("mostra a configuração sugerida e cria com a sugestão quando nada é ajustado", async () => {
    repo.previewBracket.mockResolvedValue(preview)
    repo.createBracket.mockResolvedValue({ bracket_id: "b9" })
    renderView()
    await choose()
    expect(await screen.findByText("Equipes aprovadas")).toBeTruthy()
    expect(repo.previewBracket.mock.calls[0][0]).toEqual({ modalityId: "m1", format: "GROUP_STAGE_KNOCKOUT" })
    await userEvent.click(screen.getByRole("button", { name: "Gerar chave" }))
    await waitFor(() => expect(repo.createBracket.mock.calls[0]?.[0]).toEqual({ modalityId: "m1", format: "GROUP_STAGE_KNOCKOUT", configuration: undefined }))
    await waitFor(() => expect(push).toHaveBeenCalledWith("/chaveamento?bracket=b9"))
  })

  it("envia a configuração ajustada", async () => {
    repo.previewBracket.mockResolvedValue(preview)
    repo.createBracket.mockResolvedValue({ bracket_id: "b9" })
    renderView()
    await choose()
    const groups = await screen.findByLabelText("Número de grupos")
    await userEvent.clear(groups)
    await userEvent.type(groups, "4")
    await userEvent.click(screen.getByLabelText("Disputa de 3º lugar"))
    await userEvent.click(screen.getByRole("button", { name: "Gerar chave" }))
    await waitFor(() => expect(repo.createBracket.mock.calls[0]?.[0]).toEqual({ modalityId: "m1", format: "GROUP_STAGE_KNOCKOUT", configuration: { num_groups: 4, classified_per_group: 2, has_third_place: false } }))
  })

  it("bloqueia com o motivo quando faltam equipes aprovadas", async () => {
    repo.previewBracket.mockRejectedValue(business)
    renderView()
    await choose()
    expect((await screen.findByRole("alert")).textContent).toContain("ao menos 2 times aprovados")
    expect(screen.queryByRole("button", { name: "Gerar chave" })).toBeNull()
  })

  it("mostra o erro do backend quando a criação falha", async () => {
    repo.previewBracket.mockResolvedValue(preview)
    repo.createBracket.mockRejectedValue(new AxiosError("x", "E", undefined, undefined, { status: 400, data: { error: "Já existe um chaveamento ativo criado para essa modalidade" } } as AxiosResponse))
    renderView()
    await choose()
    await userEvent.click(await screen.findByRole("button", { name: "Gerar chave" }))
    expect((await screen.findByRole("alert")).textContent).toContain("Já existe um chaveamento ativo")
    expect(push).not.toHaveBeenCalled()
  })
})
