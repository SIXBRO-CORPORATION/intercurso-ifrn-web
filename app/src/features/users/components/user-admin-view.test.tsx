import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError, type AxiosResponse } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { UserAdminView } from "./user-admin-view"

const createUser = vi.hoisted(() => vi.fn())
const updateUser = vi.hoisted(() => vi.fn())
vi.mock("../repositories/user-repository", () => ({ createUser, updateUser }))

const id = "8f14e45f-ceea-467a-9575-1c7a3f1d2b10"
const saved = { user_id: id, name: "Maria Souza", role: "MONITOR" }

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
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
})

describe("UserAdminView", () => {
  it("cria e mostra o id do usuário criado", async () => {
    createUser.mockResolvedValue(saved)
    renderView()
    await fillCreate()
    expect((await screen.findByRole("status")).textContent).toContain(id)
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
    await screen.findByRole("status")
    await userEvent.click(editForm().getByRole("button", { name: "Salvar alterações" }))
    await screen.findByText("Preencha ao menos um campo para alterar.")
    expect(screen.queryByRole("status")).toBeNull()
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
