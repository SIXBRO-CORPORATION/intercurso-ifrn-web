import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError, type AxiosResponse } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { UserAdminView } from "./user-admin-view"

const createUser = vi.hoisted(() => vi.fn())
const updateUser = vi.hoisted(() => vi.fn())
const listUsers = vi.hoisted(() => vi.fn())
vi.mock("../repositories/user-repository", () => ({ createUser, updateUser, listUsers }))

const id = "8f14e45f-ceea-467a-9575-1c7a3f1d2b10"
const saved = { user_id: id, name: "Maria Souza", role: "MONITOR" }

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } })}>
      <UserAdminView />
    </QueryClientProvider>,
  )

const createForm = () => within(screen.getByRole("form", { name: "Criar usuário" }))
const editForm = () => within(screen.getByRole("form", { name: "Editar usuário" }))

async function fillCreate() {
  await userEvent.type(createForm().getByLabelText("Nome"), "Maria Souza")
  await userEvent.type(createForm().getByLabelText("CPF"), "12345678901")
  await userEvent.type(createForm().getByLabelText("Matrícula"), "20231011")
  await userEvent.click(createForm().getByRole("button", { name: "Criar usuário" }))
}

beforeEach(() => {
  createUser.mockReset()
  updateUser.mockReset()
  listUsers.mockReset()
  listUsers.mockResolvedValue({ items: [], total: 0, page: 1, size: 20 })
})

describe("UserAdminView", () => {
  it("cria e mostra o id do usuário criado", async () => {
    createUser.mockResolvedValue(saved)
    renderView()
    await fillCreate()
    expect((await screen.findByText(/criado\. Id:/)).textContent).toContain(id)
    expect(createUser.mock.calls[0][0]).toEqual({ name: "Maria Souza", cpf: "12345678901", matricula: "20231011", role: "MONITOR" })
  })

  it("mostra o erro do backend", async () => {
    createUser.mockRejectedValue(new AxiosError("x", "E", undefined, undefined, { status: 400, data: { error: "Já existe um usuário com esse CPF" } } as AxiosResponse))
    renderView()
    await fillCreate()
    expect((await screen.findByRole("alert")).textContent).toBe("Já existe um usuário com esse CPF")
  })

  it("edita sem confirmação quando o papel não muda", async () => {
    updateUser.mockResolvedValue(saved)
    renderView()
    await userEvent.type(editForm().getByLabelText("Id do usuário"), id)
    await userEvent.selectOptions(editForm().getByLabelText("Atleta"), "true")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    await waitFor(() => expect(updateUser.mock.calls[0]?.[0]).toEqual({ user_id: id, atleta: true }))
  })

  it("só muda o papel depois de confirmar", async () => {
    updateUser.mockResolvedValue(saved)
    renderView()
    await userEvent.type(editForm().getByLabelText("Id do usuário"), id)
    await userEvent.selectOptions(editForm().getByLabelText("Papel"), "ADMIN")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    const dialog = await screen.findByRole("dialog")
    expect(updateUser).not.toHaveBeenCalled()
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }))
    expect(updateUser).not.toHaveBeenCalled()
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Mudar papel" }))
    await waitFor(() => expect(updateUser.mock.calls[0]?.[0]).toEqual({ user_id: id, role: "ADMIN" }))
  })

  it("some com o sucesso anterior numa nova tentativa inválida", async () => {
    updateUser.mockResolvedValue(saved)
    renderView()
    await userEvent.type(editForm().getByLabelText("Id do usuário"), id)
    await userEvent.selectOptions(editForm().getByLabelText("Atleta"), "true")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    await screen.findByText(/atualizado\. Id:/)
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    await screen.findByText("Preencha ao menos um campo para alterar.")
    expect(screen.queryByText(/atualizado\. Id:/)).toBeNull()
  })

  it("trava os campos enquanto grava, para o reset não apagar digitação", async () => {
    updateUser.mockReturnValue(new Promise(() => {}))
    renderView()
    await userEvent.type(editForm().getByLabelText("Id do usuário"), id)
    await userEvent.selectOptions(editForm().getByLabelText("Atleta"), "true")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    await waitFor(() => expect(editForm().getByLabelText("Id do usuário").matches(":disabled")).toBe(true))
  })

  it("some com o erro antigo da criação numa tentativa inválida", async () => {
    createUser.mockRejectedValue(new AxiosError("x", "E", undefined, undefined, { status: 400, data: { error: "Já existe um usuário com esse CPF" } } as AxiosResponse))
    renderView()
    await fillCreate()
    await screen.findByText("Já existe um usuário com esse CPF")
    await userEvent.clear(createForm().getByLabelText("Nome"))
    await userEvent.click(createForm().getByRole("button", { name: "Criar usuário" }))
    await waitFor(() => expect(screen.queryByText("Já existe um usuário com esse CPF")).toBeNull())
  })
})

const listed = { user_id: id, name: "Maria Souza", email: "maria@ifrn.edu.br", matricula: "20231011", role: "MONITOR", atleta: true, active: false }
const pageOf = (total: number, page = 1) => ({ items: [listed], total, page, size: 20 })
const lastFilters = () => listUsers.mock.calls.at(-1)?.[0]

describe("UserAdminView: listagem", () => {
  it("mostra os usuários com papel e estado", async () => {
    listUsers.mockResolvedValue(pageOf(1))
    renderView()
    const row = within(await screen.findByRole("row", { name: /Maria Souza/ }))
    for (const text of ["20231011", "maria@ifrn.edu.br", "Monitor", "Inativo", "Atleta"]) expect(row.getByText(text)).toBeTruthy()
    expect(screen.getByText("1 usuário")).toBeTruthy()
  })

  it("trata carregando, vazio e erro", async () => {
    renderView()
    expect(screen.getByText("Carregando usuários…")).toBeTruthy()
    expect(await screen.findByText("Nenhum usuário encontrado.")).toBeTruthy()
  })

  it("mostra o erro e tenta de novo", async () => {
    listUsers.mockRejectedValueOnce(new AxiosError("x", "E", undefined, undefined, { status: 403, data: {} } as AxiosResponse))
    renderView()
    expect(await screen.findByText("Não foi possível carregar os usuários.")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }))
    expect(await screen.findByText("Nenhum usuário encontrado.")).toBeTruthy()
  })

  it("busca e filtra ao enviar, voltando à primeira página", async () => {
    listUsers.mockResolvedValue(pageOf(45))
    renderView()
    await userEvent.click(await screen.findByRole("button", { name: "Próxima" }))
    await waitFor(() => expect(lastFilters().page).toBe(2))
    const search = within(screen.getByRole("search"))
    await userEvent.type(search.getByLabelText("Buscar"), "maria")
    await userEvent.selectOptions(search.getByLabelText("Papel"), "MONITOR")
    await userEvent.selectOptions(search.getByLabelText("Situação"), "false")
    await userEvent.selectOptions(search.getByLabelText("Atleta"), "true")
    await userEvent.click(search.getByRole("button", { name: "Buscar" }))
    await waitFor(() => expect(lastFilters()).toEqual({ q: "maria", role: "MONITOR", active: "false", atleta: "true", page: 1 }))
  })

  it("pagina e trava os extremos", async () => {
    listUsers.mockImplementation(({ page }) => Promise.resolve(pageOf(21, page)))
    renderView()
    expect(await screen.findByText("Página 1 de 2")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Anterior" }).matches(":disabled")).toBe(true)
    await userEvent.click(screen.getByRole("button", { name: "Próxima" }))
    expect(await screen.findByText("Página 2 de 2")).toBeTruthy()
    await waitFor(() => expect(screen.getByRole("button", { name: "Próxima" }).matches(":disabled")).toBe(true))
  })

  it("Editar leva o usuário para o formulário", async () => {
    listUsers.mockResolvedValue(pageOf(1))
    renderView()
    await userEvent.click(await screen.findByRole("button", { name: "Editar Maria Souza" }))
    expect((editForm().getByLabelText("Id do usuário") as HTMLInputElement).value).toBe(id)
    expect(editForm().getByText("Editando Maria Souza. Preencha só o que for mudar.")).toBeTruthy()
    expect(document.activeElement).toBe(editForm().getByLabelText("Nome"))
  })
})

describe("UserAdminView: da lista para o formulário", () => {
  const editButton = () => screen.findByRole("button", { name: "Editar Maria Souza" })
  beforeEach(() => listUsers.mockResolvedValue(pageOf(1)))

  it("Editar de novo no mesmo usuário leva o foco ao formulário outra vez", async () => {
    renderView()
    await userEvent.click(await editButton())
    await userEvent.click(await editButton())
    expect(document.activeElement).toBe(editForm().getByLabelText("Nome"))
  })

  it("só nomeia quem está no campo do id", async () => {
    renderView()
    await userEvent.click(await editButton())
    await userEvent.type(editForm().getByLabelText("Id do usuário"), "x")
    expect(editForm().queryByText(/Editando/)).toBeNull()
  })

  it("usa o nome novo depois de salvar", async () => {
    updateUser.mockResolvedValue({ ...listed, name: "Maria Lima" })
    renderView()
    await userEvent.click(await editButton())
    await userEvent.type(editForm().getByLabelText("Nome"), "Maria Lima")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    expect(await editForm().findByText("Editando Maria Lima. Preencha só o que for mudar.")).toBeTruthy()
    // Um envio inválido limpa o resultado da mutação; o nome novo continua.
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    await screen.findByText("Preencha ao menos um campo para alterar.")
    expect(editForm().getByText("Editando Maria Lima. Preencha só o que for mudar.")).toBeTruthy()
  })

  it("a confirmação de papel diz o nome", async () => {
    renderView()
    await userEvent.click(await editButton())
    await userEvent.selectOptions(editForm().getByLabelText("Papel"), "ADMIN")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    expect(within(await screen.findByRole("dialog")).getByText(/Maria Souza/)).toBeTruthy()
  })

  it("não troca de usuário enquanto grava, para o erro não se perder", async () => {
    updateUser.mockReturnValue(new Promise(() => {}))
    renderView()
    await userEvent.click(await editButton())
    await userEvent.selectOptions(editForm().getByLabelText("Atleta"), "true")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    await waitFor(async () => expect((await editButton()).matches(":disabled")).toBe(true))
  })
})

describe("UserAdminView: ajustes da revisão", () => {
  it("volta à última página quando a atual deixa de existir", async () => {
    let total = 21
    listUsers.mockImplementation(({ page }) => Promise.resolve({ items: page === 1 || total > 20 ? [listed] : [], total, page, size: 20 }))
    updateUser.mockImplementation(() => {
      total = 20
      return Promise.resolve(listed)
    })
    renderView()
    await userEvent.click(await screen.findByRole("button", { name: "Próxima" }))
    await screen.findByText("Página 2 de 2")
    await userEvent.click(await screen.findByRole("button", { name: "Editar Maria Souza" }))
    await userEvent.selectOptions(editForm().getByLabelText("Ativo"), "false")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    expect(await screen.findByRole("row", { name: /Maria Souza/ })).toBeTruthy()
    await waitFor(() => expect(lastFilters().page).toBe(1))
    expect(screen.queryByText("Nenhum usuário encontrado.")).toBeNull()
  })

  it("a confirmação de papel mostra a matrícula, para separar homônimos", async () => {
    listUsers.mockResolvedValue(pageOf(1))
    renderView()
    await userEvent.click(await screen.findByRole("button", { name: "Editar Maria Souza" }))
    await userEvent.selectOptions(editForm().getByLabelText("Papel"), "ADMIN")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    expect(within(await screen.findByRole("dialog")).getByText(/Maria Souza \(matrícula 20231011\)/)).toBeTruthy()
  })
})
