import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { PERSONAL_HOME, paths } from "@/config/paths"
import { AuthForm } from "@/features/auth/components/auth-form"
import { ERRORS, SERVER_ERRORS } from "@/features/auth/constants"
import { mockFetch } from "@/testing/mock-fetch"

const LOGIN = "POST /_allauth/browser/v1/auth/login"
const SIGNUP = "POST /_allauth/browser/v1/auth/signup"

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: PERSONAL_HOME, element: null },
      { path: "*", Component: AuthForm },
    ],
    { initialEntries: [path] },
  )
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

function rejectWith(status: number, code: string, param?: string) {
  return () => Response.json({ errors: [{ code, param, message: "" }] }, { status })
}

async function submitLogin() {
  const user = userEvent.setup()
  const router = renderAt(paths.auth.login)
  await user.type(screen.getByRole("textbox", { name: "Email" }), "ana@example.com")
  await user.type(screen.getByLabelText("Contraseña"), "Secreta123")
  await user.click(screen.getByRole("button", { name: "Ingresar" }))
  return router
}

async function submitSignup() {
  const user = userEvent.setup()
  renderAt(paths.auth.register)
  await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Ana")
  await user.type(screen.getByRole("textbox", { name: "Apellido" }), "Pérez")
  await user.type(screen.getByRole("textbox", { name: "Email" }), "ana@example.com")
  await user.type(screen.getByLabelText("Contraseña"), "Secreta123")
  await user.click(screen.getByRole("button", { name: "Crear cuenta" }))
}

test("cambia entre iniciar sesión y registrarse", async () => {
  const user = userEvent.setup()
  const router = renderAt(paths.auth.login)

  expect(screen.getByRole("heading", { name: "Hola de nuevo" })).toBeInTheDocument()
  expect(screen.getByRole("textbox", { name: "Email" })).toBeInTheDocument()
  expect(screen.queryByRole("textbox", { name: "Nombre" })).not.toBeInTheDocument()

  await user.click(screen.getByRole("link", { name: "Registrate" }))
  expect(await screen.findByRole("heading", { name: "Creá tu cuenta" })).toBeInTheDocument()
  expect(screen.getByRole("textbox", { name: "Nombre" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(paths.auth.register)

  await user.click(screen.getByRole("link", { name: "Iniciá sesión" }))
  expect(await screen.findByRole("heading", { name: "Hola de nuevo" })).toBeInTheDocument()
  expect(screen.queryByRole("textbox", { name: "Nombre" })).not.toBeInTheDocument()
  expect(router.state.location.pathname).toBe(paths.auth.login)
})

test("un login correcto lleva a Inicio", async () => {
  mockFetch({ [LOGIN]: () => Response.json({}) })

  const router = await submitLogin()

  await vi.waitFor(() => expect(router.state.location.pathname).toBe(PERSONAL_HOME))
})

test.each([
  ["credenciales incorrectas", rejectWith(400, "email_password_mismatch", "password"), SERVER_ERRORS.email_password_mismatch],
  ["demasiados pedidos", () => Response.json({}, { status: 429 }), ERRORS.tooManyAttempts],
  ["una respuesta que no es JSON", () => new Response("Error", { status: 500 }), ERRORS.unexpected],
])("el login avisa ante %s", async (_, respond, message = "") => {
  mockFetch({ [LOGIN]: respond })

  await submitLogin()

  expect(await screen.findByRole("alert")).toHaveTextContent(message)
})

test.each([
  ["email_taken", "email", "Email"],
  ["password_too_common", "password", "Contraseña"],
])("el error %s aparece en su campo", async (code, param, label) => {
  mockFetch({ [SIGNUP]: rejectWith(400, code, param) })

  await submitSignup()

  expect(await screen.findByRole("alert")).toHaveTextContent(SERVER_ERRORS[code] ?? "")
  expect(screen.getByLabelText(label)).toHaveAccessibleDescription(SERVER_ERRORS[code])
})

test("Continuar con Google envía el formulario que pide allauth", () => {
  renderAt(paths.auth.login)

  const form = screen.getByRole("button", { name: "Continuar con Google" }).closest("form")

  expect(form).toHaveAttribute("method", "post")
  expect(form).toHaveAttribute("action", "/_allauth/browser/v1/auth/provider/redirect")
  expect(form).toHaveFormValues({
    provider: "google",
    process: "login",
    callback_url: `${window.location.origin}${paths.auth.login}`,
  })
})

test.each([
  ["cancelled", ERRORS.googleCancelled],
  ["unknown", ERRORS.googleFailed],
])("avisa si Google vuelve con el error %s", (code, message) => {
  renderAt(`${paths.auth.login}?error=${code}`)

  expect(screen.getByRole("alert")).toHaveTextContent(message)
})
