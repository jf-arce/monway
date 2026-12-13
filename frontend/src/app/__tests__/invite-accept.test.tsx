import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

const CASA = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"
const TOKEN = "tok_abc-123"
const PREVIEW_URL = `/api/invites/${TOKEN}`

const preview = (overrides: object = {}) => ({
  household_id: null,
  household_name: "Casa",
  household_color: "#FF8800",
  role: "member",
  invited_by: "Ana",
  expires_at: "2026-12-15T10:00:00Z",
  status: "open",
  ...overrides,
})

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Setup = { signedIn?: boolean; previewResponse?: () => Response; accept?: () => Response }

function setup({ signedIn = true, previewResponse = () => Response.json(preview()), accept }: Setup = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const calls: string[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url}`
    if (key.startsWith("POST") || key.startsWith("DELETE")) calls.push(key)
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () =>
        signedIn ? Response.json({ data: { user: { email: "nico@example.com" } } }) : new Response("{}", { status: 401 }),
      "GET /api/users/me": () => Response.json({ first_name: "Nico", last_name: "Gil", email: "nico@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([]),
      [`GET ${PREVIEW_URL}`]: previewResponse,
      [`POST ${PREVIEW_URL}/accept`]: accept ?? (() => Response.json(preview({ status: "pending" }))),
    }
    const respond = responses[key]
    if (!respond) throw new Error(`Pedido sin mock: ${key}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [`/invite/${TOKEN}`] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, calls }
}

test("sin sesión muestra la invitación y los dos accesos que vuelven a ella", async () => {
  setup({ signedIn: false })

  expect(await screen.findByRole("heading", { name: "Te invitaron a Casa" })).toBeInTheDocument()
  expect(screen.getByText("Ana te invitó como Miembro.")).toBeInTheDocument()
  const next = encodeURIComponent(`/invite/${TOKEN}`)
  expect(screen.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute("href", `/auth/login?next=${next}`)
  expect(screen.getByRole("link", { name: "Crear cuenta" })).toHaveAttribute("href", `/auth/register?next=${next}`)
  expect(screen.queryByRole("button", { name: "Aceptar invitación" })).not.toBeInTheDocument()
})

test("con sesión, aceptar deja la solicitud esperando aprobación", async () => {
  const user = userEvent.setup()
  const { calls } = setup()

  await user.click(await screen.findByRole("button", { name: "Aceptar invitación" }))

  expect(await screen.findByRole("heading", { name: "Esperando aprobación" })).toBeInTheDocument()
  expect(calls).toEqual([`POST ${PREVIEW_URL}/accept`])
})

test("si ya pidió entrar, muestra que espera aprobación y no ofrece aceptar", async () => {
  setup({ previewResponse: () => Response.json(preview({ status: "pending" })) })

  expect(await screen.findByRole("heading", { name: "Esperando aprobación" })).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Aceptar invitación" })).not.toBeInTheDocument()
})

test.each([
  ["esperando aprobación", () => Response.json(preview({ status: "pending" }))],
  ["vencida o usada", () => new Response("{}", { status: 410 })],
  ["inexistente", () => new Response("{}", { status: 404 })],
])("una invitación %s deja ir a Inicio", async (_name, previewResponse) => {
  const user = userEvent.setup()
  const { router } = setup({ previewResponse })

  await user.click(await screen.findByRole("link", { name: "Ir a Inicio" }))

  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/home")
})

test("si ya es miembro, ofrece ir al hogar", async () => {
  setup({ previewResponse: () => Response.json(preview({ status: "member", household_id: CASA })) })

  expect(await screen.findByRole("heading", { name: "Ya sos parte de Casa" })).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Ir al hogar" })).toHaveAttribute("href", `/households/${CASA}/home`)
})

test("una invitación vencida o usada (410) lo explica", async () => {
  setup({ previewResponse: () => new Response("{}", { status: 410 }) })

  expect(await screen.findByRole("heading", { name: "Esta invitación ya no sirve" })).toBeInTheDocument()
})

test("un enlace que no existe (404) lo explica", async () => {
  setup({ previewResponse: () => new Response("{}", { status: 404 }) })

  expect(await screen.findByRole("heading", { name: "No encontramos esa invitación" })).toBeInTheDocument()
})

test("si el servidor falla ofrece Reintentar", async () => {
  setup({ previewResponse: () => new Response("{}", { status: 500 }) })

  expect(await screen.findByRole("button", { name: "Reintentar" })).toBeInTheDocument()
})

test("si aceptar falla, avisa y deja intentar de nuevo", async () => {
  const user = userEvent.setup()
  setup({ accept: () => new Response("{}", { status: 500 }) })

  await user.click(await screen.findByRole("button", { name: "Aceptar invitación" }))

  expect(await screen.findByText("No pudimos aceptar la invitación. Probá de nuevo.")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Aceptar invitación" })).toBeEnabled()
})
