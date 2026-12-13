import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { Toaster } from "@/components/ui/sonner"
import { InviteLink } from "../invite-link"

const URL = "https://monway.example/invitations/example-token"
const EXPIRES_AT = "2026-12-15T10:19:00Z"

function renderCopyTest(writeText: (text: string) => Promise<void>) {
  const user = userEvent.setup()
  Object.defineProperty(navigator.clipboard, "writeText", {
    configurable: true,
    value: writeText,
  })
  render(
    <>
      <InviteLink url={URL} expiresAt={EXPIRES_AT} />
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

test("muestra el enlace, el QR accesible y el vencimiento en Buenos Aires", () => {
  render(<InviteLink url={URL} expiresAt={EXPIRES_AT} />)

  expect(screen.getByText(URL)).toBeVisible()
  expect(screen.getByRole("img", { name: "Código QR de la invitación" })).toBeVisible()
  expect(screen.getByText("Vence el 15/12/2026 07:19")).toBeVisible()
})
