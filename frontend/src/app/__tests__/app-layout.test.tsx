import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"
import { mockFetch } from "@/testing/mock-fetch"
import { MOBILE_WIDTH, setViewportWidth } from "@/testing/viewport"

beforeEach(() => {
  mockFetch({
    "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
    "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
    "GET /api/households": () => Response.json([]),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  document.cookie = "sidebar_state=; max-age=0; path=/"
})

function renderHome() {
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/"] })} />
    </QueryClientProvider>,
  )
}

test("en escritorio, el sidebar navega y marca la página actual", async () => {
  const user = userEvent.setup()
  renderHome()
  expect(await screen.findByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page")

  await user.click(screen.getByRole("link", { name: "Gastos" }))

  expect(await screen.findByRole("heading", { name: "Gastos" })).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Gastos" })).toHaveAttribute("aria-current", "page")
  expect(screen.getByRole("link", { name: "Inicio" })).not.toHaveAttribute("aria-current")
})

test("contraer el sidebar queda guardado en la cookie", async () => {
  const user = userEvent.setup()
  renderHome()

  await user.click(await screen.findByRole("button", { name: "Contraer menú" }))

  expect(screen.getByRole("button", { name: "Expandir menú" })).toBeInTheDocument()
  expect(document.cookie).toContain("sidebar_state=false")
})

test("con la cookie en false, el sidebar arranca contraído", async () => {
  document.cookie = "sidebar_state=false; path=/"

  renderHome()

  expect(await screen.findByRole("button", { name: "Expandir menú" })).toBeInTheDocument()
})

test("sin foto, Personal muestra las iniciales de la cuenta", async () => {
  renderHome()

  expect(await within(await screen.findByRole("button", { name: "Espacio activo: Personal" })).findByText("AP")).toBeInTheDocument()
})

test("en celular muestra la barra inferior y no el sidebar", async () => {
  setViewportWidth(MOBILE_WIDTH)

  renderHome()

  expect(await screen.findByRole("button", { name: "Cargar gasto" })).toBeInTheDocument()
  expect(screen.getByRole("navigation", { name: "Principal" })).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Contraer menú" })).not.toBeInTheDocument()
})
