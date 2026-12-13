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

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Setup = { role: string; people: ReturnType<typeof person>[]; failWith?: number }

function setup({ role, people, failWith }: Setup) {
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
      "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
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
  return { router, calls }
}

const OWNER = person("ana", "Ana Paz", "owner", { is_me: true })
const OTHER_OWNER = person("ana", "Ana Paz", "owner")
const ADMIN = person("beto", "Beto Ruiz", "admin")

test.each(["admin", "member", "viewer"])("un %s sale del hogar y va a Personal", async (role) => {
  const user = userEvent.setup()
  const { router, calls } = setup({ role, people: [OTHER_OWNER, person("yo", "Yo Mismo", role, { is_me: true })] })

  await user.click(await screen.findByRole("button", { name: "Salir del hogar" }))
  expect(calls).toEqual([])
  await user.click(screen.getByRole("button", { name: "Salir" }))

  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/personal/home"))
  expect(calls).toEqual([{ method: "DELETE", url: `/api/households/${CASA}/members/yo`, body: undefined }])
  await vi.waitFor(() => expect(queryClient.getQueryData(["members", { kind: "household", id: CASA }])).toBeUndefined())
})

test("si salir falla, avisa y se queda en el hogar", async () => {
  const user = userEvent.setup()
  const { router } = setup({ role: "member", people: [OTHER_OWNER, person("yo", "Yo Mismo", "member", { is_me: true })], failWith: 500 })

  await user.click(await screen.findByRole("button", { name: "Salir del hogar" }))
  await user.click(screen.getByRole("button", { name: "Salir" }))

  expect(await screen.findByText("No pudimos sacarte del hogar. Probá de nuevo.")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members`)
})

test("el Dueño sin Administradores no puede salir y se le indica qué hacer", async () => {
  setup({ role: "owner", people: [OWNER, person("lola", "Lola Gil", "member")] })

  expect(await screen.findByText(/nombrá a un Administrador/)).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Salir del hogar" })).not.toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Transferir el hogar" })).not.toBeInTheDocument()
})

test("el Dueño transfiere el hogar a un Administrador", async () => {
  const user = userEvent.setup()
  const { router, calls } = setup({ role: "owner", people: [OWNER, ADMIN, person("lola", "Lola Gil", "member")] })

  await user.click(await screen.findByRole("link", { name: "Transferir el hogar" }))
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

  await user.click(await screen.findByRole("link", { name: "Eliminar el hogar" }))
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

  await user.click(await screen.findByRole("link", { name: "Eliminar el hogar" }))
  await user.type(await screen.findByLabelText("Escribí Casa para confirmar"), "Casa")
  await user.click(screen.getByRole("button", { name: "Eliminar para siempre" }))

  expect(await screen.findByText("No pudimos eliminar el hogar. Probá de nuevo.")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${CASA}/members/delete`)
})

test("solo el Dueño ve Eliminar el hogar", async () => {
  setup({ role: "admin", people: [OTHER_OWNER, person("yo", "Yo Mismo", "admin", { is_me: true })] })

  expect(await screen.findByRole("button", { name: "Salir del hogar" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Eliminar el hogar" })).not.toBeInTheDocument()
})
