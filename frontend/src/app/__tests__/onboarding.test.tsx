import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

function setup(path: string) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  vi.stubGlobal("fetch", async (url: string) => {
    const responses: Record<string, () => Response> = {
      "/_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
    }
    const respond = responses[url]
    if (!respond) throw new Error(`Pedido sin mock: GET ${url}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

test("la bienvenida muestra los 3 pasos y el aviso de privacidad", async () => {
  setup("/onboarding")

  expect(await screen.findByRole("heading", { name: "Armemos tu configuración" })).toBeInTheDocument()
  const steps = within(screen.getByRole("main")).getAllByRole("listitem")
  expect(steps.map((step) => step.textContent)).toEqual([
    expect.stringContaining("¿Con qué pagás?"),
    expect.stringContaining("Tus gastos"),
    expect.stringContaining("Tus ingresos"),
  ])
  expect(screen.getByText(/Nunca te pedimos números completos/)).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Empezar" })).toHaveAttribute("href", "/onboarding/payment-methods")
  expect(screen.getByRole("link", { name: "Lo hago después" })).toHaveAttribute("href", "/personal/home")
  expect(screen.getByRole("link", { name: "Terminar después" })).toHaveAttribute("href", "/personal/home")
})
