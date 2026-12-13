import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent, { type UserEvent } from "@testing-library/user-event"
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

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Setup = { role: string; people: ReturnType<typeof person>[]; failWith?: number; path?: string }

function setup({ role, people, failWith, path = "members" }: Setup) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const calls: { method: string; url: string; body: unknown }[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET"
    if (method !== "GET") {
      calls.push({ method, url, body: init?.body ? JSON.parse(String(init.body)) : undefined })
      return failWith ? new Response("{}", { status: failWith }) : new Response(null, { status: 204 })
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([{ id: CASA, name: "Casa", color: "#FF8800", role, member_count: people.length }]),
      [`GET /api/households/${CASA}`]: () => Response.json({ kind: "household", name: "Casa", role }),
      [`GET /api/households/${CASA}/members`]: () => Response.json(people),
      [`GET /api/households/${CASA}/invites`]: () =>
        Response.json([{ id: "inv1", role: "member", created_by: "Ana Paz", expires_at: "2026-12-15T10:00:00Z" }]),
      "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
    }
    const respond = responses[`${method} ${url}`]
    if (!respond) throw new Error(`Pedido sin mock: ${method} ${url}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [`/households/${CASA}/${path}`] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, calls }
}

async function openActions(user: UserEvent) {
  await user.click(await screen.findByRole("button", { name: "Acciones del hogar" }))
  return within(await screen.findByRole("menu"))
}

const chooseAction = async (user: UserEvent, name: string) =>
  user.click((await openActions(user)).getByRole("menuitem", { name }))

const OWNER = person("ana", "Ana Paz", "owner", { is_me: true })
const OTHER_OWNER = person("ana", "Ana Paz", "owner")
const ADMIN = person("beto", "Beto Ruiz", "admin")

test.each(["admin", "member", "viewer"])("un %s sale del hogar y va a Personal", async (role) => {
  const user = userEvent.setup()
  const { router, calls } = setup({ role, people: [OTHER_OWNER, person("yo", "Yo Mismo", role, { is_me: true })] })

  await chooseAction(user, "Salir del hogar")
  expect(calls).toEqual([])
  await user.click(screen.getByRole("button", { name: "Salir" }))

  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/personal/home"))
  expect(calls).toEqual([{ method: "DELETE", url: `/api/households/${CASA}/members/yo`, body: undefined }])
  await vi.waitFor(() => expect(queryClient.getQueryData(["members", { kind: "household", id: CASA }])).toBeUndefined())
})

test("si salir falla, avisa y se queda en el hogar", async () => {
  const user = userEvent.setup()
  const { router } = setup({ role: "member", people: [OTHER_OWNER, person("yo", "Yo Mismo", "member", { is_me: true })], failWith: 500 })

  await chooseAction(user, "Salir del hogar")
  await user.click(screen.getByRole("button", { name: "Salir" }))

  expect(await screen.findByText("No pudimos sacarte del hogar. Probá de nuevo.")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members`)
})

test("el Dueño sin Administradores no puede salir y al transferir se le indica qué hacer", async () => {
  const user = userEvent.setup()
  setup({ role: "owner", people: [OWNER, person("lola", "Lola Gil", "member")] })

  const menu = await openActions(user)
  expect(menu.queryByRole("menuitem", { name: "Salir del hogar" })).not.toBeInTheDocument()
  await user.click(menu.getByRole("menuitem", { name: "Transferir el hogar" }))

  expect(await screen.findByText(/No hay Administradores. Nombrá a uno/)).toBeInTheDocument()
})

test("el Dueño transfiere el hogar a un Administrador", async () => {
  const user = userEvent.setup()
  const { router, calls } = setup({ role: "owner", people: [OWNER, ADMIN, person("lola", "Lola Gil", "member")] })

  await chooseAction(user, "Transferir el hogar")
  const dialog = await screen.findByRole("dialog", { name: "Transferir el hogar" })
  expect(dialog).not.toHaveTextContent("Lola Gil")
  expect(screen.getByRole("button", { name: "Transferir" })).toBeDisabled()
  await user.click(screen.getByRole("radio", { name: /Beto Ruiz/ }))
  await user.click(screen.getByRole("button", { name: "Transferir" }))

  await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/households/${CASA}/members`))
  expect(calls).toEqual([{ method: "POST", url: `/api/households/${CASA}/transfer`, body: { member_id: "beto" } }])
})

test("eliminar el hogar se habilita solo con el nombre exacto y lleva a Personal", async () => {
  const user = userEvent.setup()
  const { router, calls } = setup({ role: "owner", people: [OWNER] })

  await chooseAction(user, "Eliminar el hogar")
  const submit = await screen.findByRole("button", { name: "Eliminar para siempre" })
  const input = screen.getByLabelText("Escribí Casa para confirmar")
  expect(submit).toBeDisabled()
  await user.type(input, "casa")
  expect(submit).toBeDisabled()
  await user.clear(input)
  await user.type(input, "Casa")
  expect(submit).toBeEnabled()
  await user.click(submit)

  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/personal/home"))
  expect(calls).toEqual([{ method: "DELETE", url: `/api/households/${CASA}`, body: undefined }])
})

test("si eliminar falla, avisa y no sale del hogar", async () => {
  const user = userEvent.setup()
  const { router } = setup({ role: "owner", people: [OWNER], failWith: 500 })

  await chooseAction(user, "Eliminar el hogar")
  await user.type(await screen.findByLabelText("Escribí Casa para confirmar"), "Casa")
  await user.click(screen.getByRole("button", { name: "Eliminar para siempre" }))

  expect(await screen.findByText("No pudimos eliminar el hogar. Probá de nuevo.")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members/delete`)
})

const PENDING = person("caro", "Caro Gil", "member", { status: "pending", email_verified: true })

// Qué ve cada rol en Hogar: lo que no le corresponde no aparece
test.each([
  { role: "owner", manages: true, owns: true },
  { role: "admin", manages: true, owns: false },
  { role: "member", manages: false, owns: false },
  { role: "viewer", manages: false, owns: false },
])("un $role ve solo las secciones y acciones de su rol", async ({ role, manages, owns }) => {
  const user = userEvent.setup()
  const me = owns ? OWNER : person("yo", "Yo Mismo", role, { is_me: true })
  setup({ role, people: owns ? [me, ADMIN, PENDING] : [OTHER_OWNER, ADMIN, me, PENDING] })

  const members = within(await screen.findByRole("region", { name: "Miembros" }))
  expect(await members.findByText("Beto Ruiz")).toBeInTheDocument()

  if (manages) await screen.findByRole("region", { name: "Invitaciones abiertas" })

  const main = within(screen.getByRole("main"))
  const shown = {
    invite: main.queryByRole("link", { name: "Invitar" }) !== null,
    pending: main.queryByRole("region", { name: "Por aprobar" }) !== null,
    openInvites: main.queryByRole("region", { name: "Invitaciones abiertas" }) !== null,
    approve: main.queryByRole("button", { name: "Aprobar" }) !== null,
    reject: main.queryByRole("button", { name: "Rechazar" }) !== null,
    onlyOwnerNote: main.queryByText("Solo el Dueño aprueba o rechaza.") !== null,
  }
  expect(shown).toEqual({
    invite: manages,
    pending: manages,
    openInvites: manages,
    approve: owns,
    reject: owns,
    onlyOwnerNote: manages && !owns,
  })

  const menu = await openActions(user)
  expect(menu.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
    ...(manages ? ["Editar hogar"] : []),
    ...(owns ? ["Transferir el hogar", "Eliminar el hogar"] : ["Salir del hogar"]),
  ])
})

test.each(
  ["admin", "member", "viewer"].flatMap((role) => ["transfer", "delete"].map((path) => ({ role, path }))),
)("un $role que abre $path por URL vuelve a Hogar", async ({ role, path }) => {
  const { router } = setup({
    role,
    people: [OTHER_OWNER, person("yo", "Yo Mismo", role, { is_me: true })],
    path: `members/${path}`,
  })

  expect(await screen.findByRole("region", { name: "Miembros" })).toBeInTheDocument()
  await vi.waitFor(() => expect(router.state.location.pathname).toBe(`/households/${CASA}/members`))
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
})
