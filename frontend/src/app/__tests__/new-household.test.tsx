import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent, { type UserEvent } from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

const NEW_ID = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
})

function setup(create: (body: unknown) => Response, path = "/personal/expenses?new=household") {
  const bodies: unknown[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url}`
    if (key === "POST /api/households") {
      const body: unknown = JSON.parse(String(init?.body))
      bodies.push(body)
      return create(body)
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([]),
      [`GET /api/households/${NEW_ID}`]: () => Response.json({ kind: "household", name: "Casa", role: "owner" }),
    }
    const respond = responses[key]
    if (!respond) throw new Error(`Pedido sin mock: ${key}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, bodies }
}

const created = () =>
  Response.json({ id: NEW_ID, name: "Casa", color: "#F472B6", role: "owner", member_count: 1 }, { status: 201 })

test("crear un hogar lo manda al backend y lleva a su Inicio", async () => {
  const user = userEvent.setup()
  const { router, bodies } = setup(created)

  await user.type(await screen.findByLabelText("Nombre"), "  Casa ")
  await user.click(screen.getByRole("radio", { name: "Rosa" }))
  await user.click(screen.getByRole("button", { name: "Crear hogar" }))

  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/households/${NEW_ID}/home`)
  expect(bodies).toEqual([{ name: "Casa", color: "#F472B6" }])
})

test("sin nombre no manda nada y avisa", async () => {
  const user = userEvent.setup()
  const { bodies } = setup(created)

  await user.click(await screen.findByRole("button", { name: "Crear hogar" }))

  expect(await screen.findByText("Escribí el nombre del hogar.")).toBeInTheDocument()
  expect(bodies).toEqual([])
})

test("el color elegido queda marcado y se ve en la vista previa", async () => {
  const user = userEvent.setup()
  setup(created)

  await user.type(await screen.findByLabelText("Nombre"), "Campo")
  await user.click(screen.getByRole("radio", { name: "Violeta" }))

  expect(screen.getByRole("radio", { name: "Violeta" })).toBeChecked()
  expect(screen.getByRole("radio", { name: "Verde" })).not.toBeChecked()
  expect(screen.getByRole("group", { name: "Así se va a ver" })).toHaveTextContent("Campo")
})

test("si el backend falla, muestra el error y se queda en el formulario", async () => {
  const user = userEvent.setup()
  const { router } = setup(() => new Response("Error", { status: 500 }))

  await user.type(await screen.findByLabelText("Nombre"), "Casa")
  await user.click(screen.getByRole("button", { name: "Crear hogar" }))

  expect(await screen.findByText("No pudimos conectarnos. Probá de nuevo en un rato.")).toBeInTheDocument()
  expect(screen.getByRole("dialog", { name: "Crear hogar" })).toBeInTheDocument()
  expect(router.state.location.search).toBe("?new=household")
})

test.each([
  ["Cancelar", (user: UserEvent) => user.click(screen.getByRole("button", { name: "Cancelar" }))],
  ["Cerrar", (user: UserEvent) => user.click(screen.getByRole("button", { name: "Cerrar" }))],
  ["Escape", (user: UserEvent) => user.keyboard("{Escape}")],
])("%s cierra el diálogo y deja la pantalla de abajo", async (_name, close) => {
  const user = userEvent.setup()
  const { router } = setup(created, "/personal/expenses?month=2026-12&new=household")

  await screen.findByRole("dialog", { name: "Crear hogar" })
  await close(user)

  await vi.waitFor(() => expect(router.state.location.search).toBe("?month=2026-12"))
  expect(router.state.location.pathname).toBe("/personal/expenses")
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  expect(screen.getByRole("heading", { name: "Gastos" })).toBeInTheDocument()
})

test("la URL vieja abre el diálogo sobre Inicio", async () => {
  const { router } = setup(created, "/households/new")

  expect(await screen.findByRole("dialog", { name: "Crear hogar" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/home")
})
