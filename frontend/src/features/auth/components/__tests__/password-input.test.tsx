import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test } from "vitest"
import { PasswordInput } from "@/features/auth/components/password-input"

test("muestra y oculta la contraseña", async () => {
  const user = userEvent.setup()
  render(<PasswordInput aria-label="Contraseña" />)
  const input = screen.getByLabelText("Contraseña")

  expect(input).toHaveAttribute("type", "password")

  await user.click(screen.getByRole("button", { name: "Mostrar contraseña" }))
  expect(input).toHaveAttribute("type", "text")

  await user.click(screen.getByRole("button", { name: "Ocultar contraseña" }))
  expect(input).toHaveAttribute("type", "password")
})
