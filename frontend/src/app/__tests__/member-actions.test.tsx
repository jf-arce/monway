import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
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
      [`GET /api/households/${CASA}/invites`]: () => Response.json([]),
    }
    const respond = responses[key]
    if (!respond) throw new Error(`Pedido sin mock: ${key}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [`/households/${CASA}/members`] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { calls }
}

test("el Dueño cambia el rol desde la fila", async () => {
  const user = userEvent.setup()
  const { calls } = setup()

  const select = await screen.findByRole("combobox", { name: "Rol de Beto Ruiz" })
  expect(select).toHaveTextContent("Solo lectura")
  await user.click(select)
  await user.click(await screen.findByRole("option", { name: /Administrador/ }))

  expect(await screen.findByText("Rol actualizado")).toBeInTheDocument()
  expect(calls).toEqual([{ method: "PATCH", url: `/api/households/${CASA}/members/beto`, body: { role: "admin" } }])
  await vi.waitFor(() => expect(screen.getByRole("combobox", { name: "Rol de Beto Ruiz" })).toHaveTextContent("Administrador"))
})

test("quitar pide confirmación y después saca a la persona de la lista", async () => {
  const user = userEvent.setup()
  const { calls } = setup()

  await user.click(await screen.findByRole("button", { name: "Quitar a Beto Ruiz del hogar" }))
  expect(calls).toEqual([])
  expect(screen.getByText("¿Quitar a Beto Ruiz del hogar? Pierde el acceso enseguida.")).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Quitar" }))

  expect(await screen.findByText("Se quitó a la persona del hogar")).toBeInTheDocument()
  expect(calls).toEqual([{ method: "DELETE", url: `/api/households/${CASA}/members/beto`, body: undefined }])
  await vi.waitFor(() => expect(screen.queryByText("Beto Ruiz")).not.toBeInTheDocument())
})

test("cancelar la confirmación no quita a nadie", async () => {
  const user = userEvent.setup()
  const { calls } = setup()

  await user.click(await screen.findByRole("button", { name: "Quitar a Beto Ruiz del hogar" }))
  await user.click(screen.getByRole("button", { name: "Cancelar" }))

  expect(screen.getByRole("button", { name: "Quitar a Beto Ruiz del hogar" })).toBeInTheDocument()
  expect(calls).toEqual([])
})

test("el Dueño edita a los demás, pero no a sí mismo", async () => {
  setup()

  const list = within(await within(await screen.findByRole("region", { name: "Miembros" })).findByRole("list"))
  expect(await list.findByText(/Ana Paz/)).toBeInTheDocument()
  expect(list.getAllByRole("combobox")).toHaveLength(1)
  expect(list.getAllByRole("button")).toHaveLength(1)
  expect(list.getByText("Dueño")).toBeInTheDocument()
})

test.each(["admin", "member", "viewer"])("un %s ve los roles fijos, sin selector ni botón de quitar", async (role) => {
  setup({ role })

  const list = within(await within(await screen.findByRole("region", { name: "Miembros" })).findByRole("list"))
  expect(await list.findByText("Beto Ruiz")).toBeInTheDocument()
  expect(list.queryByRole("combobox")).not.toBeInTheDocument()
  expect(list.queryByRole("button")).not.toBeInTheDocument()
})

test("si el servidor responde 409 al cambiar el rol, avisa y deja el rol anterior", async () => {
  const user = userEvent.setup()
  setup({ action: () => new Response("{}", { status: 409 }) })

  await user.click(await screen.findByRole("combobox", { name: "Rol de Beto Ruiz" }))
  await user.click(await screen.findByRole("option", { name: /Administrador/ }))

  expect(await screen.findByText("Algo cambió en el hogar. Actualizá la pantalla y probá de nuevo.")).toBeInTheDocument()
  expect(screen.getByRole("combobox", { name: "Rol de Beto Ruiz" })).toHaveTextContent("Solo lectura")
})

test("si el servidor responde 409 al quitar, avisa y deja el diálogo abierto", async () => {
  const user = userEvent.setup()
  setup({ action: () => new Response("{}", { status: 409 }) })

  await user.click(await screen.findByRole("button", { name: "Quitar a Beto Ruiz del hogar" }))
  await user.click(screen.getByRole("button", { name: "Quitar" }))

  expect(await screen.findByRole("alert")).toHaveTextContent("Algo cambió en el hogar. Actualizá la pantalla y probá de nuevo.")
  expect(screen.getByRole("button", { name: "Quitar" })).toBeInTheDocument()
})
