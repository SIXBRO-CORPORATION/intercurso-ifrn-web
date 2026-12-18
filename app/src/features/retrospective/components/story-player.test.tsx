import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StoryPlayer } from "./story-player"

afterEach(cleanup)

const list = [
  { id: "a", eyebrow: "Abertura", title: "Seu 2026", text: "um" },
  { id: "b", eyebrow: "Fim", title: "Resumo", text: "dois" },
]

describe("StoryPlayer", () => {
  it("avança, volta e fecha pelo teclado", async () => {
    const onClose = vi.fn()
    render(<StoryPlayer chapters={list} onClose={onClose} />)
    await userEvent.keyboard("{ArrowRight}")
    expect(screen.getByRole("heading", { name: "Resumo" })).toBeTruthy()
    await userEvent.keyboard("{ArrowLeft}")
    expect(screen.getByRole("heading", { name: "Seu 2026" })).toBeTruthy()
    await userEvent.keyboard("{Escape}")
    expect(onClose).toHaveBeenCalled()
  })

  it("pausa pelo botão", async () => {
    render(<StoryPlayer chapters={list} onClose={() => {}} />)
    await userEvent.click(screen.getByRole("button", { name: "Pausar" }))
    expect(screen.getByRole("button", { name: "Continuar" })).toBeTruthy()
  })
})
