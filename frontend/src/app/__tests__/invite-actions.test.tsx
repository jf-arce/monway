import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

const CASA = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"
const TOKEN = "tok_abc-123"

const OWNER = { id: "ana", name: "Ana Paz", email: "ana@example.com", avatar_url: null, role: "owner", status: "active", is_me: true, email_verified: null }
const OPEN = { id: "inv1", role: "member", created_by: "Ana Paz", created_at: "2026-12-13T10:00:00Z", expires_at: "2026-12-15T10:00:00Z" }

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Setup = { role: string; createFails?: boolean; createStatus?: number }

function setup({ role, createFails, createStatus = 500 }: Setup, path: string) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  let invites = [OPEN]
  const calls: { method: string; url: string; body: unknown }[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET"
    const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined
    if (method === "POST" && url === `/api/households/${CASA}/invites`) {
      calls.push({ method, url, body })
      if (createFails) return new Response("{}", { status: createStatus })
      return Response.json({ ...OPEN, id: "inv2", token: TOKEN }, { status: 201 })
    }
    if (method === "DELETE" && url === `/api/households/${CASA}/invites/inv1`) {
      calls.push({ method, url, body })
      invites = []
      return new Response(null, { status: 204 })
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([{ id: CASA, name: "Casa", color: "#FF8800", role, member_count: 1 }]),
      [`GET /api/households/${CASA}`]: () => Response.json({ kind: "household", name: "Casa", role }),
      [`GET /api/households/${CASA}/members`]: () => Response.json([OWNER]),
      [`GET /api/households/${CASA}/invites`]: () => Response.json(invites),
    }
    const respond = responses[`${method} ${url}`]
    if (!respond) throw new Error(`Pedido sin mock: ${method} ${url}`)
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

const MEMBERS = `/households/${CASA}/members`

test("el Dueño puede invitar con cualquier rol salvo Dueño", async () => {
  const user = userEvent.setup()
  setup({ role: "owner" }, `${MEMBERS}/invite`)

  const dialog = await screen.findByRole("dialog", { name: "Invitar al hogar" })
  await user.click(within(dialog).getByRole("combobox", { name: "Entran como" }))
  expect(await screen.findAllByRole("option")).toHaveLength(3)
  expect(screen.getByRole("option", { name: /Administrador/ })).toBeInTheDocument()
  expect(screen.queryByRole("option", { name: /Dueño/ })).not.toBeInTheDocument()
})

test("el Administrador no puede invitar Administradores", async () => {
  const user = userEvent.setup()
  setup({ role: "admin" }, `${MEMBERS}/invite`)

  const dialog = await screen.findByRole("dialog", { name: "Invitar al hogar" })
  await user.click(within(dialog).getByRole("combobox", { name: "Entran como" }))
  expect(await screen.findAllByRole("option")).toHaveLength(2)
  expect(screen.queryByRole("option", { name: /Administrador/ })).not.toBeInTheDocument()
})

test.each(["member", "viewer"])("un %s que entra por URL vuelve a Hogar", async (role) => {
  const { router } = setup({ role }, `${MEMBERS}/invite`)

  expect(await screen.findByRole("heading", { level: 1, name: "Casa" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(MEMBERS)
  expect(screen.queryByRole("link", { name: "Invitar" })).not.toBeInTheDocument()
})

test("generar una invitación muestra el enlace y el QR", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ role: "owner" }, `${MEMBERS}/invite`)

  await user.click(await screen.findByRole("combobox", { name: "Entran como" }))
  await user.click(await screen.findByRole("option", { name: /Solo lectura/ }))
  await user.click(screen.getByRole("button", { name: "Generar enlace" }))

  expect(await screen.findByText(`${window.location.origin}/invite/${TOKEN}`)).toBeInTheDocument()
  await user.click(screen.getByRole("tab", { name: "QR" }))
  expect(await screen.findByRole("img", { name: "Código QR de la invitación" })).toBeInTheDocument()
  expect(calls).toEqual([{ method: "POST", url: `/api/households/${CASA}/invites`, body: { role: "viewer" } }])
})

test("si falla generar, avisa y deja intentar de nuevo", async () => {
  const user = userEvent.setup()
  setup({ role: "owner", createFails: true }, `${MEMBERS}/invite`)

  await user.click(await screen.findByRole("button", { name: "Generar enlace" }))

  expect(await screen.findByText("No pudimos generar el enlace. Probá de nuevo.")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Generar enlace" })).toBeEnabled()
})

test("las invitaciones abiertas se anulan desde Hogar", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ role: "admin" }, MEMBERS)

  const section = await screen.findByRole("region", { name: "Invitaciones abiertas" })
  expect(await within(section).findByText("Miembro")).toBeInTheDocument()
  expect(section).toHaveTextContent("Por Ana Paz")
  await user.click(within(section).getByRole("button", { name: "Anular" }))

  await vi.waitFor(() =>
    expect(screen.queryByRole("region", { name: "Invitaciones abiertas" })).not.toBeInTheDocument(),
  )
  expect(calls).toEqual([{ method: "DELETE", url: `/api/households/${CASA}/invites/inv1`, body: undefined }])
})

test("Miembro y Solo lectura no ven invitaciones ni el botón", async () => {
  setup({ role: "member" }, MEMBERS)

  expect(await screen.findByRole("heading", { level: 1, name: "Casa" })).toBeInTheDocument()
  expect(screen.queryByRole("region", { name: "Invitaciones abiertas" })).not.toBeInTheDocument()
})

test("con la invitación generada desaparece el rol y Generar otro vuelve al estado anterior", async () => {
  const user = userEvent.setup()
  setup({ role: "owner" }, `${MEMBERS}/invite`)

  await user.click(await screen.findByRole("button", { name: "Generar enlace" }))
  expect(await screen.findByText(`${window.location.origin}/invite/${TOKEN}`)).toBeInTheDocument()
  expect(screen.queryByRole("combobox", { name: "Entran como" })).not.toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Listo" })).toBeInTheDocument()

  await user.click(screen.getByRole("button", { name: "Generar otro" }))

  expect(screen.getByRole("combobox", { name: "Entran como" })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Generar enlace" })).toBeEnabled()
  expect(screen.queryByText(`${window.location.origin}/invite/${TOKEN}`)).not.toBeInTheDocument()
})

test("Invitar se abre desde Hogar", async () => {
  const user = userEvent.setup()
  const { router } = setup({ role: "owner" }, MEMBERS)

  await user.click(await screen.findByRole("link", { name: "Invitar" }))

  expect(await screen.findByRole("dialog", { name: "Invitar al hogar" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`${MEMBERS}/invite`)
})

test("si el servidor falla, el mensaje pide reintentar", async () => {
  const user = userEvent.setup()
  setup({ role: "owner", createFails: true, createStatus: 500 }, `${MEMBERS}/invite`)

  await user.click(await screen.findByRole("button", { name: "Generar enlace" }))

  expect(await screen.findByText("No pudimos generar el enlace. Probá de nuevo.")).toBeInTheDocument()
})

test("si ya no tiene permiso (403), lo dice en lugar de pedir reintentar", async () => {
  const user = userEvent.setup()
  setup({ role: "owner", createFails: true, createStatus: 403 }, `${MEMBERS}/invite`)

  await user.click(await screen.findByRole("button", { name: "Generar enlace" }))

  expect(await screen.findByText("Ya no tenés permiso para hacer esto.")).toBeInTheDocument()
  expect(screen.queryByText("No pudimos generar el enlace. Probá de nuevo.")).not.toBeInTheDocument()
})
