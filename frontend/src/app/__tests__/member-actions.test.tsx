import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

const CASA = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"

const person = (id: string, name: string, role: string, extra: object = {}) => ({
  id,
  name,
  email: `${id}@example.com`,
  avatar_url: null,
  role,
  status: "active",
  is_me: false,
  email_verified: null,
  ...extra,
})

const ANA = person("ana", "Ana Paz", "owner", { is_me: true })
const BETO = person("beto", "Beto Ruiz", "viewer")

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Calls = { method: string; url: string; body: unknown }[]

function setup({ role = "owner", action }: { role?: string; action?: () => Response } = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  let people = [ANA, BETO]
  const calls: Calls = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET"
    const key = `${method} ${url}`
    if (url === `/api/households/${CASA}/members/beto` && method !== "GET") {
      calls.push({ method, url, body: init?.body ? JSON.parse(String(init.body)) : undefined })
      if (action) return action()
      if (method === "DELETE") {
        people = people.filter((candidate) => candidate.id !== "beto")
        return new Response(null, { status: 204 })
      }
      people = people.map((candidate) => (candidate.id === "beto" ? { ...candidate, role: "admin" } : candidate))
      return Response.json(people[1])
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([{ id: CASA, name: "Casa", color: "#FF8800", role, member_count: people.length }]),
      [`GET /api/households/${CASA}`]: () => Response.json({ kind: "household", name: "Casa", role }),
      [`GET /api/households/${CASA}/members`]: () => Response.json(people),
    }
    const respond = responses[key]
    if (!respond) throw new Error(`Pedido sin mock: ${key}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [`/households/${CASA}/members/beto`] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, calls }
}

test("el Dueño cambia el rol y vuelve a la lista con el rol nuevo", async () => {
  const user = userEvent.setup()
  const { router, calls } = setup()

  const dialog = await screen.findByRole("dialog", { name: "Miembro" })
  expect(dialog).toHaveTextContent("Beto Ruiz")
  expect(screen.getByRole("radio", { name: /Solo lectura/ })).toBeChecked()
  expect(screen.getByRole("button", { name: "Guardar rol" })).toBeDisabled()
  await user.click(screen.getByText("Edita el hogar, invita personas y anula invitaciones."))
  await user.click(screen.getByRole("button", { name: "Guardar rol" }))

  await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/households/${CASA}/members`))
  expect(calls).toEqual([{ method: "PATCH", url: `/api/households/${CASA}/members/beto`, body: { role: "admin" } }])
  expect(await screen.findByText("Administrador")).toBeInTheDocument()
})

test("quitar pide confirmación y después saca a la persona de la lista", async () => {
  const user = userEvent.setup()
  const { router, calls } = setup()

  await user.click(await screen.findByRole("button", { name: "Quitar del hogar" }))
  expect(calls).toEqual([])
  expect(screen.getByText("¿Quitar a Beto Ruiz del hogar? Pierde el acceso enseguida.")).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Quitar" }))

  await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/households/${CASA}/members`))
  expect(calls).toEqual([{ method: "DELETE", url: `/api/households/${CASA}/members/beto`, body: undefined }])
  await vi.waitFor(() => expect(screen.queryByText("Beto Ruiz")).not.toBeInTheDocument())
})

test("cancelar la confirmación no quita a nadie", async () => {
  const user = userEvent.setup()
  const { calls } = setup()

  await user.click(await screen.findByRole("button", { name: "Quitar del hogar" }))
  await user.click(screen.getByRole("button", { name: "Cancelar" }))

  expect(screen.getByRole("button", { name: "Quitar del hogar" })).toBeInTheDocument()
  expect(calls).toEqual([])
})

test.each(["admin", "member", "viewer"])("un %s ve el rol pero no las acciones", async (role) => {
  setup({ role })

  expect(await screen.findByRole("dialog", { name: "Miembro" })).toHaveTextContent("Rol: Solo lectura")
  expect(screen.queryByRole("radio")).not.toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Quitar del hogar" })).not.toBeInTheDocument()
})

test("si el servidor responde 409, avisa y deja el panel abierto", async () => {
  const user = userEvent.setup()
  const { router } = setup({ action: () => new Response("{}", { status: 409 }) })

  await user.click(await screen.findByRole("button", { name: "Quitar del hogar" }))
  await user.click(screen.getByRole("button", { name: "Quitar" }))

  expect(await screen.findByText("Algo cambió en el hogar. Actualizá la pantalla y probá de nuevo.")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members/beto`)
})

test("un miembro que ya no existe vuelve a la lista", async () => {
  const { router } = setup()
  await router.navigate(`/households/${CASA}/members/nadie`)

  await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/households/${CASA}/members`))
})
