import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

const HOUSEHOLD_ID = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"

type Method = { id: string; kind: string; name: string; last4: string; closing_day: number | null; due_day: number | null }

const method = (id: string, kind: string, name: string, extra: Partial<Method> = {}): Method => ({
  id,
  kind,
  name,
  last4: "",
  closing_day: null,
  due_day: null,
  ...extra,
})

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Setup = {
  methods?: Method[]
  path?: string
  // Respuesta a las escrituras: por defecto salen bien
  write?: (method: string, url: string, body: unknown) => Response
  listFails?: boolean
}

function setup({ methods = [], path = "/personal/payment-methods", write, listFails }: Setup = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const calls: { method: string; url: string; body: unknown }[] = []
  let current = methods
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const verb = init?.method ?? "GET"
    if (verb !== "GET") {
      const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined
      calls.push({ method: verb, url, body })
      if (write) return write(verb, url, body)
      if (verb === "DELETE") {
        current = current.filter((item) => !url.endsWith(item.id))
        return new Response(null, { status: 204 })
      }
      return Response.json(method("new", "account", "Nuevo"), { status: 201 })
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([]),
      "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
      "GET /api/personal/payment-methods": () => (listFails ? new Response("{}", { status: 500 }) : Response.json(current)),
      [`GET /api/households/${HOUSEHOLD_ID}`]: () => Response.json({ kind: "household", name: "Casa", role: "owner" }),
    }
    const respond = responses[`GET ${url}`]
    if (!respond) throw new Error(`Pedido sin mock: GET ${url}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, calls }
}

test("sin medios muestra el estado vacío y el efectivo apagado", async () => {
  setup()

  expect(await screen.findByText("Todavía no cargaste medios de pago")).toBeInTheDocument()
  expect(screen.getByRole("switch", { name: "Pago en efectivo" })).not.toBeChecked()
})

test("lista los medios por grupo con su detalle", async () => {
  setup({
    methods: [
      method("a", "account", "Cuenta sueldo", { last4: "1234" }),
      method("c", "credit_card", "Visa", { closing_day: 25, due_day: 5 }),
      method("k", "cash", "Efectivo"),
    ],
  })

  expect(await screen.findByRole("link", { name: /Cuenta sueldo/ })).toHaveTextContent("Termina en 1234")
  expect(screen.getByRole("link", { name: /Visa/ })).toHaveTextContent("Cierra el 25 · Vence el 5")
  expect(screen.getByRole("switch", { name: "Pago en efectivo" })).toBeChecked()
})

test("si falla la carga, avisa y deja reintentar", async () => {
  setup({ listFails: true })

  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar tus medios de pago.")
  expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument()
})

test("bajo un hogar redirige a los medios de Personal", async () => {
  const { router } = setup({ path: `/households/${HOUSEHOLD_ID}/payment-methods` })

  expect(await screen.findByRole("heading", { name: "Medios de pago" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/payment-methods")
})

test("Más lleva a los medios de pago", async () => {
  const user = userEvent.setup()
  const { router } = setup({ path: "/personal/more" })

  await user.click(await screen.findByRole("link", { name: "Medios de pago" }))

  expect(router.state.location.pathname).toBe("/personal/payment-methods")
})
