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
const listed = { user_id: id, name: "Maria Souza", email: "maria@ifrn.edu.br", matricula: "20231011", role: "MONITOR", atleta: true, active: false }
const pageOf = (total: number, page = 1) => ({ items: [listed], total, page, size: 20 })
const lastFilters = () => listUsers.mock.calls.at(-1)?.[0]

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } })}>
      <UserAdminView />
    </QueryClientProvider>,
  )

const dialog = () => within(screen.getByRole("dialog"))
const badRequest = (error: string) => new AxiosError("x", "E", undefined, undefined, { status: 400, data: { error } } as AxiosResponse)

async function openCreate() {
  await userEvent.click(screen.getByRole("button", { name: "Novo usuário" }))
  await userEvent.type(dialog().getByLabelText("Nome"), "Maria Souza")
  await userEvent.type(dialog().getByLabelText("CPF"), "12345678901")
  await userEvent.type(dialog().getByLabelText("Matrícula"), "20231011")
}

async function openEdit() {
  await userEvent.click(await screen.findByRole("button", { name: "Editar Maria Souza" }))
}

const submit = (name = "Salvar alterações") => userEvent.click(dialog().getByRole("button", { name }))

beforeEach(() => {
  createUser.mockReset()
  updateUser.mockReset()
  listUsers.mockReset()
  listUsers.mockResolvedValue({ items: [], total: 0, page: 1, size: 20 })
})

describe("UserAdminView: criação", () => {
  it("cria num diálogo, fecha e avisa", async () => {
    createUser.mockResolvedValue(listed)
    renderView()
    await openCreate()
    await submit("Criar usuário")
    expect(await screen.findByText("Maria Souza foi criado como Monitor.")).toBeTruthy()
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(createUser.mock.calls[0][0]).toEqual({ name: "Maria Souza", cpf: "12345678901", matricula: "20231011", role: "MONITOR" })
  })

  it("mantém o diálogo com o erro do backend", async () => {
    createUser.mockRejectedValue(badRequest("Já existe um usuário com esse CPF"))
    renderView()
    await openCreate()
    await submit("Criar usuário")
    expect((await dialog().findByRole("alert")).textContent).toBe("Já existe um usuário com esse CPF")
  })
})

describe("UserAdminView: edição", () => {
  beforeEach(() => listUsers.mockResolvedValue(pageOf(1)))

  it("abre preenchido e envia só o que mudou", async () => {
    updateUser.mockResolvedValue(listed)
    renderView()
    await openEdit()
    expect((dialog().getByLabelText("Nome") as HTMLInputElement).value).toBe("Maria Souza")
    expect((dialog().getByLabelText("Papel") as HTMLSelectElement).value).toBe("MONITOR")
    await userEvent.selectOptions(dialog().getByLabelText("Ativo"), "true")
    await submit()
    expect(await screen.findByText("Alterações de Maria Souza salvas.")).toBeTruthy()
    expect(updateUser.mock.calls[0][0]).toEqual({ user_id: id, active: true })
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("não envia sem alteração nem deixa apagar o e-mail", async () => {
    renderView()
    await openEdit()
    await submit()
    expect((await dialog().findByRole("alert")).textContent).toBe("Altere ao menos um campo.")
    await userEvent.clear(dialog().getByLabelText("E-mail"))
    await submit()
    expect(await dialog().findByText("O e-mail não pode ser removido.")).toBeTruthy()
    expect(updateUser).not.toHaveBeenCalled()
  })

  it("só muda o papel depois de confirmar, mostrando quem é", async () => {
    updateUser.mockResolvedValue(listed)
    renderView()
    await openEdit()
    await userEvent.selectOptions(dialog().getByLabelText("Papel"), "ADMIN")
    await submit()
    expect(await dialog().findByText(/Maria Souza \(matrícula 20231011\)/)).toBeTruthy()
    await submit("Voltar")
    expect((dialog().getByLabelText("Papel") as HTMLSelectElement).value).toBe("ADMIN")
    expect(updateUser).not.toHaveBeenCalled()
    await submit()
    await submit("Mudar papel")
    await waitFor(() => expect(updateUser.mock.calls[0]?.[0]).toEqual({ user_id: id, role: "ADMIN" }))
  })

  it("trava os campos e não fecha enquanto grava", async () => {
    updateUser.mockReturnValue(new Promise(() => {}))
    renderView()
    await openEdit()
    await userEvent.selectOptions(dialog().getByLabelText("Ativo"), "true")
    await submit()
    await waitFor(() => expect(dialog().getByLabelText("Nome").matches(":disabled")).toBe(true))
    await userEvent.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).not.toBeNull()
  })
})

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

})

describe("UserAdminView: achados do QA", () => {
  beforeEach(() => listUsers.mockResolvedValue(pageOf(1)))

  it("devolve o foco a quem abriu o diálogo", async () => {
    renderView()
    const edit = await screen.findByRole("button", { name: "Editar Maria Souza" })
    await userEvent.click(edit)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(document.activeElement).toBe(edit))
    const create = screen.getByRole("button", { name: "Novo usuário" })
    await userEvent.click(create)
    await submit("Cancelar")
    await waitFor(() => expect(document.activeElement).toBe(create))
  })

  it("tira o aviso de nada alterado quando o erro passa a ser outro", async () => {
    renderView()
    await openEdit()
    await submit()
    await dialog().findByText("Altere ao menos um campo.")
    await userEvent.clear(dialog().getByLabelText("E-mail"))
    await submit()
    await dialog().findByText("O e-mail não pode ser removido.")
    expect(dialog().queryByText("Altere ao menos um campo.")).toBeNull()
    await userEvent.clear(dialog().getByLabelText("Nome"))
    await submit()
    await dialog().findByText(/Informe o nome/)
    expect(dialog().queryByText("Altere ao menos um campo.")).toBeNull()
  })

  it("Esc na confirmação volta à edição, sem perder o que foi digitado", async () => {
    renderView()
    await openEdit()
    await userEvent.selectOptions(dialog().getByLabelText("Papel"), "ADMIN")
    await submit()
    await userEvent.keyboard("{Escape}")
    expect((dialog().getByLabelText("Papel") as HTMLSelectElement).value).toBe("ADMIN")
  })

  it("desativa o X enquanto grava", async () => {
    updateUser.mockReturnValue(new Promise(() => {}))
    renderView()
    await openEdit()
    await userEvent.selectOptions(dialog().getByLabelText("Ativo"), "true")
    await submit()
    await waitFor(() => expect(dialog().getByRole("button", { name: "Fechar janela" }).matches(":disabled")).toBe(true))
  })

  it("some com o erro antigo da criação numa tentativa inválida", async () => {
    createUser.mockRejectedValue(badRequest("Já existe um usuário com esse CPF"))
    renderView()
    await openCreate()
    await submit("Criar usuário")
    await dialog().findByText("Já existe um usuário com esse CPF")
    await userEvent.clear(dialog().getByLabelText("Nome"))
    await submit("Criar usuário")
    await waitFor(() => expect(dialog().queryByText("Já existe um usuário com esse CPF")).toBeNull())
  })
})

describe("UserAdminView: página que deixa de existir", () => {
  it("volta à última página quando a atual some depois de salvar", async () => {
    let total = 21
    listUsers.mockImplementation(({ page }) => Promise.resolve({ items: page === 1 || total > 20 ? [listed] : [], total, page, size: 20 }))
    updateUser.mockImplementation(() => {
      total = 20
      return Promise.resolve(listed)
    })
    renderView()
    await userEvent.click(await screen.findByRole("button", { name: "Próxima" }))
    await screen.findByText("Página 2 de 2")
    await openEdit()
    await userEvent.selectOptions(dialog().getByLabelText("Ativo"), "true")
    await submit()
    await waitFor(() => expect(lastFilters().page).toBe(1))
    expect(await screen.findByRole("row", { name: /Maria Souza/ })).toBeTruthy()
  })
})
