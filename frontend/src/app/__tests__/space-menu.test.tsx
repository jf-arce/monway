import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"
import { mockFetch } from "@/testing/mock-fetch"
import { MOBILE_WIDTH, setViewportWidth } from "@/testing/viewport"

const CASA = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"
const CAMPO = "0b8d3a52-7c1e-4d0b-8f6a-52d9e4c1b377"

const session = () => Response.json({ data: { user: { email: "ana@example.com" } } })
const me = () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null })
const list = () =>
  Response.json([
    { id: CAMPO, name: "Campo", color: "#112233", role: "viewer", member_count: 1 },
    { id: CASA, name: "Casa", color: "#FF8800", role: "owner", member_count: 3 },
  ])
const space = (role: string) => () => Response.json({ kind: "household", name: "Casa", role })

function setup(responses: Record<string, () => Response> = {}) {
  mockFetch({
    "GET /_allauth/browser/v1/auth/session": session,
    "GET /api/users/me": me,
    "GET /api/households": list,
    [`GET /api/households/${CASA}`]: space("owner"),
    [`GET /api/households/${CAMPO}`]: space("viewer"),
    ...responses,
  })
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
  setViewportWidth(1280)
})

test("el menú lista Personal y cada hogar, con el activo marcado", async () => {
  const user = userEvent.setup()
  setup()
  renderAt("/personal/expenses")

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Personal" }))

  expect(await screen.findByRole("menuitemradio", { name: /Personal/ })).toBeChecked()
  expect(await screen.findByRole("menuitemradio", { name: /Casa/ })).not.toBeChecked()
  expect(screen.getByText("3 miembros · gastos compartidos")).toBeInTheDocument()
  expect(screen.getByText("1 miembro · gastos compartidos")).toBeInTheDocument()
})

test("elegir un hogar conserva la sección", async () => {
  const user = userEvent.setup()
  setup()
  const router = renderAt("/personal/expenses")

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Personal" }))
  await user.click(await screen.findByRole("menuitemradio", { name: /Casa/ }))

  expect(await screen.findByRole("button", { name: "Espacio activo: Casa" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/expenses`)
})

test("pasar de Ingresos a un hogar lleva a su Inicio", async () => {
  const user = userEvent.setup()
  setup()
  const router = renderAt("/personal/income")

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Personal" }))
  await user.click(await screen.findByRole("menuitemradio", { name: /Casa/ }))

  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/home`)
})

test("pasar de un hogar a otro cambia la URL", async () => {
  const user = userEvent.setup()
  setup()
  const router = renderAt(`/households/${CASA}/members`)

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Casa" }))
  await user.click(await screen.findByRole("menuitemradio", { name: /Campo/ }))

  expect(await screen.findByRole("button", { name: "Espacio activo: Campo" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CAMPO}/members`)
})

test("volver a Personal desde un hogar", async () => {
  const user = userEvent.setup()
  setup()
  const router = renderAt(`/households/${CASA}/expenses`)

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Casa" }))
  await user.click(await screen.findByRole("menuitemradio", { name: /Personal/ }))

  expect(await screen.findByRole("button", { name: "Espacio activo: Personal" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/expenses")
})

test("sin hogares el menú solo ofrece Personal y crear un hogar", async () => {
  const user = userEvent.setup()
  setup({ "GET /api/households": () => Response.json([]) })
  const router = renderAt("/personal/home")

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Personal" }))
  await user.click(await screen.findByRole("menuitem", { name: "Crear hogar" }))

  expect(await screen.findByRole("dialog", { name: "Crear hogar" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/home")
  expect(router.state.location.search).toBe("?new=household")
})

test("si falla la lista de hogares, ofrece reintentar y sigue en el espacio actual", async () => {
  const user = userEvent.setup()
  let attempts = 0
  setup({
    "GET /api/households": () => {
      attempts += 1
      return attempts === 1 ? new Response("Error", { status: 500 }) : list()
    },
  })
  queryClient.setDefaultOptions({ queries: { retry: false } })
  renderAt("/personal/home")

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Personal" }))
  await user.click(await screen.findByRole("menuitem", { name: /Reintentar/ }))

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Personal" }))
  expect(await screen.findByRole("menuitemradio", { name: /Casa/ })).toBeInTheDocument()
})

test("con rol de solo lectura no aparece Cargar gasto", async () => {
  setup()
  renderAt(`/households/${CAMPO}/home`)

  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Cargar gasto" })).not.toBeInTheDocument()
})

test("en celular, solo lectura tampoco ve el botón de cargar", async () => {
  setViewportWidth(MOBILE_WIDTH)
  setup()
  renderAt(`/households/${CAMPO}/home`)

  expect(await screen.findByRole("navigation", { name: "Principal" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Cargar gasto" })).not.toBeInTheDocument()
})

test("el dueño sí ve Cargar gasto", async () => {
  setup()
  renderAt(`/households/${CASA}/home`)

  expect(await screen.findByRole("link", { name: "Cargar gasto" })).toBeInTheDocument()
})

test("la navegación de un hogar tiene Hogar y no Ingresos ni Movimientos", async () => {
  setup()
  renderAt(`/households/${CASA}/home`)

  expect(await screen.findByRole("link", { name: "Hogar" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Movimientos" })).not.toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Ingresos" })).not.toBeInTheDocument()
})
