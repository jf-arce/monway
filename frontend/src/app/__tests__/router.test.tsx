import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent, { type UserEvent } from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { ERRORS } from "@/features/auth/constants"
import { queryClient } from "@/lib/query-client"
import { mockFetch } from "@/testing/mock-fetch"

const SESSION = "/_allauth/browser/v1/auth/session"
const EMAIL = "ana@example.com"

const guest = () => Response.json({}, { status: 401 })
const member = () => Response.json({ data: { user: { email: EMAIL } } })
const me = () => Response.json({ first_name: "Ana", last_name: "Paz", email: EMAIL, avatar_url: null })
const ME = "GET /api/users/me"

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
})

function renderAt(path: string) {
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </QueryClientProvider>,
  )
}

test.each([
  ["/", "Hola de nuevo"],
  ["/auth/login", "Hola de nuevo"],
  ["/auth/register", "Creá tu cuenta"],
])("sin sesión, %s muestra el acceso", async (path, heading) => {
  mockFetch({ [`GET ${SESSION}`]: guest })

  renderAt(path)

  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument()
})

test.each(["/", "/auth/login"])("con sesión, %s muestra Inicio", async (path) => {
  mockFetch({ [`GET ${SESSION}`]: member, [ME]: me })

  renderAt(path)

  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(screen.getByText(EMAIL)).toBeInTheDocument()
})

async function signOut(user: UserEvent) {
  await user.click(await screen.findByRole("button", { name: "Cuenta" }))
  await user.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }))
}

test("cerrar sesión vuelve al acceso", async () => {
  const user = userEvent.setup()
  let session = member
  mockFetch({
    [ME]: me,
    [`GET ${SESSION}`]: () => session(),
    [`DELETE ${SESSION}`]: () => {
      session = guest
      return guest()
    },
  })
  renderAt("/")

  await signOut(user)

  expect(await screen.findByRole("heading", { name: "Hola de nuevo" })).toBeInTheDocument()
})

test("si cerrar sesión falla, avisa y se queda en Inicio", async () => {
  const user = userEvent.setup()
  mockFetch({
    [ME]: me,
    [`GET ${SESSION}`]: member,
    [`DELETE ${SESSION}`]: () => new Response("Error", { status: 500 }),
  })
  renderAt("/")

  await signOut(user)

  expect(await screen.findByText(ERRORS.unexpected)).toBeInTheDocument()
  expect(screen.getByRole("heading", { name: "Inicio" })).toBeInTheDocument()
})

test.each(["/expenses", "/income", "/more"])("sin sesión, %s redirige al acceso", async (path) => {
  mockFetch({ [`GET ${SESSION}`]: guest })

  renderAt(path)

  expect(await screen.findByRole("heading", { name: "Hola de nuevo" })).toBeInTheDocument()
})

test.each([
  ["/expenses", "Gastos"],
  ["/income", "Ingresos"],
  ["/more", "Más"],
])("con sesión, %s muestra su título", async (path, heading) => {
  mockFetch({ [`GET ${SESSION}`]: member, [ME]: me })

  renderAt(path)

  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument()
})

test("una ruta inexistente muestra la página no encontrada", async () => {
  renderAt("/no-existe")

  expect(await screen.findByRole("heading", { name: "No encontramos esa página" })).toBeInTheDocument()
})
