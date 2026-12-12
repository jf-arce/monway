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
const HOUSEHOLDS = "GET /api/households"
const HOUSEHOLD_ID = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"
const HOUSEHOLD = `GET /api/households/${HOUSEHOLD_ID}`
const NO_HOUSEHOLDS = () => Response.json([])
const household = (role = "owner") => () => Response.json({ kind: "household", name: "Casa", role })
const households = () =>
  Response.json([{ id: HOUSEHOLD_ID, name: "Casa", color: "#FF8800", role: "owner", member_count: 2 }])

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
})

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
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

test.each(["/", "/auth/login", "/personal"])("con sesión, %s lleva a Inicio de Personal", async (path) => {
  const user = userEvent.setup()
  mockFetch({ [`GET ${SESSION}`]: member, [ME]: me, [HOUSEHOLDS]: NO_HOUSEHOLDS })

  const router = renderAt(path)

  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/home")
  await user.click(await screen.findByRole("button", { name: "Espacio activo: Personal" }))
  expect(await screen.findByText(EMAIL)).toBeInTheDocument()
})

async function signOut(user: UserEvent) {
  await user.click(await screen.findByRole("button", { name: "Espacio activo: Personal" }))
  await user.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }))
}

test("cerrar sesión vuelve al acceso", async () => {
  const user = userEvent.setup()
  let session = member
  mockFetch({
    [ME]: me,
    [HOUSEHOLDS]: NO_HOUSEHOLDS,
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
    [HOUSEHOLDS]: NO_HOUSEHOLDS,
    [`GET ${SESSION}`]: member,
    [`DELETE ${SESSION}`]: () => new Response("Error", { status: 500 }),
  })
  renderAt("/")

  await signOut(user)

  expect(await screen.findByText(ERRORS.unexpected)).toBeInTheDocument()
  expect(screen.getByRole("heading", { name: "Inicio" })).toBeInTheDocument()
})

test.each(["/personal/expenses", "/personal/income", "/households/abc/more"])(
  "sin sesión, %s redirige al acceso",
  async (path) => {
    mockFetch({ [`GET ${SESSION}`]: guest })

    renderAt(path)

    expect(await screen.findByRole("heading", { name: "Hola de nuevo" })).toBeInTheDocument()
  },
)

test.each([
  ["/personal/expenses", "Gastos"],
  ["/personal/transactions", "Movimientos"],
  ["/personal/income", "Ingresos"],
  ["/personal/more", "Más"],
  [`/households/${HOUSEHOLD_ID}/expenses`, "Gastos"],
  [`/households/${HOUSEHOLD_ID}/transactions`, "Movimientos"],
  [`/households/${HOUSEHOLD_ID}/more`, "Más"],
])("con sesión, %s muestra su título", async (path, heading) => {
  mockFetch({ [`GET ${SESSION}`]: member, [ME]: me, [HOUSEHOLDS]: households, [HOUSEHOLD]: household() })

  renderAt(path)

  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument()
})

test("un hogar sin ruta propia lleva a su Inicio", async () => {
  mockFetch({ [`GET ${SESSION}`]: member, [ME]: me, [HOUSEHOLDS]: households, [HOUSEHOLD]: household() })

  const router = renderAt(`/households/${HOUSEHOLD_ID}`)

  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${HOUSEHOLD_ID}/home`)
})

test("Ingresos bajo un hogar redirige a Ingresos de Personal", async () => {
  mockFetch({ [`GET ${SESSION}`]: member, [ME]: me, [HOUSEHOLDS]: households, [HOUSEHOLD]: household() })

  const router = renderAt(`/households/${HOUSEHOLD_ID}/income`)

  expect(await screen.findByRole("heading", { name: "Ingresos" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/income")
})

test("un hogar ajeno muestra el aviso y deja volver a Personal", async () => {
  const user = userEvent.setup()
  mockFetch({
    [`GET ${SESSION}`]: member,
    [ME]: me,
    [HOUSEHOLDS]: NO_HOUSEHOLDS,
    [HOUSEHOLD]: () => new Response("No encontrado", { status: 404 }),
  })

  const router = renderAt(`/households/${HOUSEHOLD_ID}/home`)

  expect(await screen.findByRole("heading", { name: "No encontramos ese hogar" })).toBeInTheDocument()
  await user.click(screen.getByRole("link", { name: "Ir a Personal" }))
  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/home")
})

test("si falla la validación del hogar, muestra el error", async () => {
  mockFetch({
    [`GET ${SESSION}`]: member,
    [ME]: me,
    [HOUSEHOLDS]: households,
    [HOUSEHOLD]: () => new Response("Error", { status: 500 }),
  })

  renderAt(`/households/${HOUSEHOLD_ID}/home`)

  expect(await screen.findByRole("heading", { name: "Algo salió mal" })).toBeInTheDocument()
})

test.each(["/expenses", "/income", "/home"])("la ruta vieja %s da página no encontrada", async (path) => {
  mockFetch({ [`GET ${SESSION}`]: member })

  renderAt(path)

  expect(await screen.findByRole("heading", { name: "No encontramos esa página" })).toBeInTheDocument()
})

test("una ruta inexistente muestra la página no encontrada", async () => {
  renderAt("/no-existe")

  expect(await screen.findByRole("heading", { name: "No encontramos esa página" })).toBeInTheDocument()
})
