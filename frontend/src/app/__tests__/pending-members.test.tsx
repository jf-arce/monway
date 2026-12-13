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

const OWNER = person("ana", "Ana Paz", "owner", { is_me: true })
const GOOGLE = person("carla", "Carla Gil", "member", { status: "pending", email_verified: true })
const PASSWORD = person("dario", "", "viewer", { status: "pending", email_verified: false })

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

function setup(role: string) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  let people = [OWNER, GOOGLE, PASSWORD]
  const calls: string[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET"
    if (method === "POST" && url === `/api/households/${CASA}/members/carla/approve`) {
      calls.push(`${method} ${url}`)
      people = people.map((candidate) => (candidate.id === "carla" ? { ...candidate, status: "active" } : candidate))
      return Response.json(people[1])
    }
    if (method === "DELETE" && url === `/api/households/${CASA}/members/dario`) {
      calls.push(`${method} ${url}`)
      people = people.filter((candidate) => candidate.id !== "dario")
      return new Response(null, { status: 204 })
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([{ id: CASA, name: "Casa", color: "#FF8800", role, member_count: 1 }]),
      [`GET /api/households/${CASA}`]: () => Response.json({ kind: "household", name: "Casa", role }),
      [`GET /api/households/${CASA}/members`]: () => Response.json(people),
      [`GET /api/households/${CASA}/invites`]: () => Response.json([]),
    }
    const respond = responses[`${method} ${url}`]
    if (!respond) throw new Error(`Pedido sin mock: ${method} ${url}`)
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

test("el Dueño ve a cada pendiente con el estado de su email", async () => {
  setup("owner")

  const section = await screen.findByRole("region", { name: "Por aprobar" })
  const [google, password] = within(section).getAllByRole("listitem")
  expect(google).toHaveTextContent("Carla Gil")
  expect(google).toHaveTextContent("Email verificado")
  expect(google).not.toHaveTextContent("Aprobá solo si sabés quién es.")
  expect(password).toHaveTextContent("dario@example.com")
  expect(password).toHaveTextContent("Email sin verificar. Aprobá solo si sabés quién es.")
})

test("aprobar pasa a la persona a la lista de miembros", async () => {
  const user = userEvent.setup()
  const { calls } = setup("owner")

  const section = await screen.findByRole("region", { name: "Por aprobar" })
  await user.click(within(within(section).getAllByRole("listitem")[0]).getByRole("button", { name: "Aprobar" }))

  const members = await screen.findByRole("region", { name: "Miembros" })
  expect(await within(members).findByText("Carla Gil")).toBeInTheDocument()
  expect(calls).toEqual([`POST /api/households/${CASA}/members/carla/approve`])
  expect(within(section).queryByText("Carla Gil")).not.toBeInTheDocument()
})

test("rechazar saca a la persona de la sección y no la suma a los miembros", async () => {
  const user = userEvent.setup()
  const { calls } = setup("owner")

  const section = await screen.findByRole("region", { name: "Por aprobar" })
  await user.click(within(within(section).getAllByRole("listitem")[1]).getByRole("button", { name: "Rechazar" }))

  await vi.waitFor(() => expect(within(section).queryByText("dario@example.com")).not.toBeInTheDocument())
  expect(calls).toEqual([`DELETE /api/households/${CASA}/members/dario`])
  expect(within(screen.getByRole("region", { name: "Miembros" })).queryByText("dario@example.com")).not.toBeInTheDocument()
})

test("el Administrador ve los pendientes pero sin botones", async () => {
  setup("admin")

  const section = await screen.findByRole("region", { name: "Por aprobar" })
  expect(section).toHaveTextContent("Carla Gil")
  expect(within(section).queryByRole("button")).not.toBeInTheDocument()
  expect(section).toHaveTextContent("Solo el Dueño aprueba o rechaza.")
})

test("Miembro y Solo lectura no ven la sección", async () => {
  setup("member")

  expect(await screen.findByRole("region", { name: "Miembros" })).toBeInTheDocument()
  expect(screen.queryByRole("region", { name: "Por aprobar" })).not.toBeInTheDocument()
})
