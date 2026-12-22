import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"
import { MOBILE_WIDTH, setViewportWidth } from "@/testing/viewport"

const CASA = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
  setViewportWidth(1280)
})

const ANA = { id: "m1", name: "Ana Paz", email: "ana@example.com", avatar_url: null, role: "owner", status: "active", is_me: true, email_verified: null }
const BETO = { id: "m2", name: "", email: "beto@example.com", avatar_url: null, role: "viewer", status: "active", is_me: false, email_verified: null }
const CARLA = { id: "m3", name: "Carla Gil", email: "carla@example.com", avatar_url: null, role: "member", status: "pending", is_me: false, email_verified: false }

type Setup = { role?: string; patch?: (body: unknown) => Response; members?: () => Response }

function setup({ role = "owner", patch, members = () => Response.json([ANA, BETO, CARLA]) }: Setup = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const state = { name: "Casa", color: "#FF8800" }
  const bodies: unknown[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url}`
    if (key === `PATCH /api/households/${CASA}`) {
      const body: unknown = JSON.parse(String(init?.body))
      bodies.push(body)
      const response = patch ? patch(body) : Response.json({ id: CASA, ...state, role, member_count: 2 })
      if (response.ok && typeof body === "object" && body !== null && "name" in body && "color" in body) {
        state.name = String(body.name)
        state.color = String(body.color)
      }
      return response
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([{ id: CASA, ...state, role, member_count: 2 }]),
      [`GET /api/households/${CASA}/members`]: members,
      [`GET /api/households/${CASA}`]: () => Response.json({ kind: "household", name: state.name, role }),
    }
    const respond = responses[key]
    if (!respond) throw new Error(`Pedido sin mock: ${key}`)
    return respond()
  })
  return { bodies }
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

test("un Miembro que abre la edición por URL vuelve a Hogar", async () => {
  setup({ role: "member" })
  const router = renderAt(`/households/${CASA}/members/edit`)

  expect(await screen.findByRole("heading", { level: 1, name: "Casa" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members`)
})

test("guardar manda los cambios y el menú muestra el nombre nuevo", async () => {
  const user = userEvent.setup()
  const { bodies } = setup()
  const router = renderAt(`/households/${CASA}/members/edit`)

  const name = await screen.findByLabelText("Nombre")
  expect(name).toHaveValue("Casa")
  expect(screen.getByRole("radio", { name: "Naranja" })).not.toBeChecked()
  await user.clear(name)
  await user.type(name, "Campo")
  await user.click(screen.getByRole("radio", { name: "Violeta" }))
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }))

  expect(await screen.findByRole("heading", { level: 1, name: "Campo" })).toBeInTheDocument()
  expect(bodies).toEqual([{ name: "Campo", color: "#A78BFA" }])
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members`)
  expect(await screen.findByRole("button", { name: "Espacio activo: Campo" })).toBeInTheDocument()
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
})

test("si el servidor rechaza los datos, muestra el error y se queda en el formulario", async () => {
  const user = userEvent.setup()
  setup({ patch: () => new Response("{}", { status: 422 }) })
  const router = renderAt(`/households/${CASA}/members/edit`)

  await user.click(await screen.findByRole("button", { name: "Guardar cambios" }))

  expect(await screen.findByText("No pudimos guardar los cambios. Revisá los datos y probá de nuevo.")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members/edit`)
})

test("Editar abre un diálogo y cancelar vuelve a Hogar sin guardar", async () => {
  const user = userEvent.setup()
  const { bodies } = setup()
  const router = renderAt(`/households/${CASA}/members`)

  await user.click(await screen.findByRole("button", { name: "Acciones del hogar" }))
  await user.click(await screen.findByRole("menuitem", { name: "Editar hogar" }))
  expect(await screen.findByRole("dialog", { name: "Editar hogar" })).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Cancelar" }))

  await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/households/${CASA}/members`))
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  expect(bodies).toEqual([])
})

test("la URL vieja de edición abre el diálogo", async () => {
  setup()
  const router = renderAt(`/households/${CASA}/edit`)

  expect(await screen.findByRole("dialog", { name: "Editar hogar" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members/edit`)
})

test("Hogar se abre desde Más en el celular", async () => {
  const user = userEvent.setup()
  setViewportWidth(MOBILE_WIDTH)
  setup()
  renderAt(`/households/${CASA}/more`)

  await user.click(await within(await screen.findByRole("main")).findByRole("link", { name: /Hogar/ }))

  expect(await screen.findByRole("heading", { level: 1, name: "Casa" })).toBeInTheDocument()
})

test("Más no ofrece Hogar en Personal", async () => {
  setup()
  renderAt("/personal/more")

  expect(await screen.findByRole("heading", { name: "Más" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: /Hogar/ })).not.toBeInTheDocument()
})

test("Configuración del hogar lleva a Hogar", async () => {
  const user = userEvent.setup()
  setup()
  renderAt(`/households/${CASA}/home`)

  await user.click(await screen.findByRole("button", { name: "Espacio activo: Casa" }))
  await user.click(await screen.findByRole("menuitem", { name: "Configuración del hogar" }))

  expect(await screen.findByRole("heading", { level: 1, name: "Casa" })).toBeInTheDocument()
})

test("la lista muestra a cada persona activa con su rol", async () => {
  setup()
  renderAt(`/households/${CASA}/members`)

  const list = within(await screen.findByRole("region", { name: "Miembros" })).getByRole("list")
  const [ana, beto, ...others] = within(list).getAllByRole("listitem")
  expect(others).toHaveLength(0)
  expect(ana).toHaveTextContent("Ana Paz · Vos")
  expect(ana).toHaveTextContent("ana@example.com")
  expect(ana).toHaveTextContent("Dueño")
  expect(beto).toHaveTextContent("beto@example.com")
  expect(beto).toHaveTextContent("Solo lectura")
})

test("la barra inferior de un hogar tiene Hogar y lo marca", async () => {
  setViewportWidth(MOBILE_WIDTH)
  setup()
  renderAt(`/households/${CASA}/members`)

  const nav = within(await screen.findByRole("navigation", { name: "Principal" }))
  expect(nav.getByRole("link", { name: "Hogar" })).toHaveAttribute("aria-current", "page")
  expect(nav.getByRole("link", { name: "Más" })).not.toHaveAttribute("aria-current")
})

test("en escritorio, el sidebar lista Hogar y lo marca sin pasar por Más", async () => {
  setup()
  renderAt(`/households/${CASA}/members`)

  const nav = within(await screen.findByRole("navigation", { name: "Principal" }))
  expect(nav.getByRole("link", { name: "Hogar" })).toHaveAttribute("aria-current", "page")
  expect(nav.queryByRole("link", { name: "Más" })).not.toBeInTheDocument()
})

test("si falla la lista, ofrece Reintentar y la carga de nuevo", async () => {
  const user = userEvent.setup()
  let fail = true
  setup({ members: () => (fail ? new Response("Error", { status: 500 }) : Response.json([ANA])) })
  renderAt(`/households/${CASA}/members`)

  expect(await screen.findByText("No pudimos cargar los miembros.")).toBeInTheDocument()
  fail = false
  await user.click(screen.getByRole("button", { name: "Reintentar" }))

  expect(await screen.findByText("Ana Paz")).toBeInTheDocument()
})

const LUCIA = { id: "m4", name: "Lucía Gil", email: "lucia@example.com", avatar_url: null, role: "admin", status: "active", is_me: false, email_verified: null }

const DIEGO = { id: "m5", name: "Diego Ruiz", email: "diego@example.com", avatar_url: null, role: "member", status: "active", is_me: false, email_verified: null }
const EVA = { id: "m6", name: "Eva Sosa", email: "eva@example.com", avatar_url: null, role: "member", status: "active", is_me: false, email_verified: null }

test("los filtros buscan por nombre, suman roles y se limpian", async () => {
  const user = userEvent.setup()
  setup({ members: () => Response.json([ANA, BETO, LUCIA, DIEGO, EVA]) })
  renderAt(`/households/${CASA}/members`)

  const search = await screen.findByRole("searchbox", { name: "Buscar miembros" })
  const list = screen.getByRole("region", { name: "Miembros" })
  expect(within(list).getAllByRole("listitem")).toHaveLength(5)

  await user.type(search, "gil lucia")
  expect(within(list).getAllByRole("listitem")).toHaveLength(1)
  expect(screen.getByRole("status")).toHaveTextContent("1 resultado")

  await user.clear(search)
  await user.click(screen.getByRole("combobox", { name: "Filtrar por rol" }))
  await user.click(await screen.findByRole("option", { name: "Dueño" }))
  await user.click(screen.getByRole("option", { name: "Administrador" }))
  expect(screen.getByRole("combobox", { name: "Filtrar por rol" })).toHaveTextContent("2 roles")
  expect(screen.getByRole("listbox")).toBeInTheDocument()
  await user.keyboard("{Escape}")
  expect(within(list).getAllByRole("listitem")).toHaveLength(2)

  await user.type(search, "beto")
  expect(await screen.findByText("No hay miembros que coincidan")).toBeInTheDocument()

  await user.click(screen.getByRole("button", { name: "Limpiar filtros" }))
  expect(within(list).getAllByRole("listitem")).toHaveLength(5)
  expect(search).toHaveValue("")
})

test("los filtros se ven aunque haya un solo miembro", async () => {
  setup({ members: () => Response.json([ANA]) })
  renderAt(`/households/${CASA}/members`)

  expect(await screen.findByRole("searchbox", { name: "Buscar miembros" })).toBeInTheDocument()
})
