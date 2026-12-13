import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { Toaster } from "@/components/ui/sonner"
import { InviteLink, InviteQr } from "../invite-link"

const URL = "https://monway.example/invitations/example-token"

function renderCopyTest(writeText: (text: string) => Promise<void>) {
  const user = userEvent.setup()
  Object.defineProperty(navigator.clipboard, "writeText", {
    configurable: true,
    value: writeText,
  })
  render(
    <>
      <InviteLink url={URL} />
      <Toaster />
    </>,
  )
  return user
}

test("copia el enlace y confirma que se copió", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  const user = renderCopyTest(writeText)

  await user.click(screen.getByRole("button", { name: "Copiar" }))

  expect(writeText).toHaveBeenCalledWith(URL)
  expect(await screen.findByRole("button", { name: "Copiado" })).toBeVisible()
  expect(await screen.findByText("Enlace copiado")).toBeVisible()
})

test("avisa si falla la copia del enlace", async () => {
  const user = renderCopyTest(vi.fn().mockRejectedValue(new Error("Clipboard unavailable")))

  await user.click(screen.getByRole("button", { name: "Copiar" }))

  expect(await screen.findByText("No pudimos copiar el enlace. Copialo a mano.")).toBeVisible()
  expect(screen.getByRole("button", { name: "Copiar" })).toBeVisible()
})

test("muestra el enlace", () => {
  render(<InviteLink url={URL} />)

  expect(screen.getByText(URL)).toBeVisible()
})

test("muestra el QR accesible", () => {
  render(<InviteQr url={URL} />)

  expect(screen.getByRole("img", { name: "Código QR de la invitación" })).toBeVisible()
})
