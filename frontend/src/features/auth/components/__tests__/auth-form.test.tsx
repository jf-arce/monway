import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { expect, test } from "vitest"
import { paths } from "@/config/paths"
import { AuthForm } from "@/features/auth/components/auth-form"

test("cambia entre iniciar sesión y registrarse", async () => {
  const user = userEvent.setup()
  const router = createMemoryRouter([{ path: "*", Component: AuthForm }], { initialEntries: [paths.auth.login] })
  render(<RouterProvider router={router} />)

  expect(screen.getByRole("heading", { name: "Hola de nuevo" })).toBeInTheDocument()
  expect(screen.getByRole("textbox", { name: "Correo" })).toBeInTheDocument()
  expect(screen.queryByRole("textbox", { name: "Nombre" })).not.toBeInTheDocument()

  await user.click(screen.getByRole("link", { name: "Registrate" }))
  expect(await screen.findByRole("heading", { name: "Creá tu cuenta" })).toBeInTheDocument()
  expect(screen.getByRole("textbox", { name: "Nombre" })).toBeInTheDocument()
  expect(screen.getByRole("switch", { name: /Acepto los términos/ })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(paths.auth.register)

  await user.click(screen.getByRole("link", { name: "Iniciá sesión" }))
  expect(await screen.findByRole("heading", { name: "Hola de nuevo" })).toBeInTheDocument()
  expect(screen.queryByRole("textbox", { name: "Nombre" })).not.toBeInTheDocument()
  expect(router.state.location.pathname).toBe(paths.auth.login)
})
