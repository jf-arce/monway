import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { LoginForm } from "@/features/auth/components/login-form"
import { ERRORS } from "@/features/auth/constants"

test("valida el correo antes de enviar", async () => {
  const onSubmit = vi.fn()
  const user = userEvent.setup()
  render(<LoginForm onSubmit={onSubmit} />)

  await user.type(screen.getByRole("textbox", { name: "Correo" }), "ana@")
  await user.type(screen.getByLabelText("Contraseña"), "x")
  await user.click(screen.getByRole("button", { name: "Ingresar" }))

  expect(await screen.findByText(ERRORS.emailInvalid)).toBeInTheDocument()
  expect(onSubmit).not.toHaveBeenCalled()
})
