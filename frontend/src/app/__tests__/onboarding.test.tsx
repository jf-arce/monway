import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

const HOUSING = "c1000000-0000-4000-8000-000000000001"

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Method = { id: string; kind: string; name: string; provider: string; bank: string; last4: string; closing_day: number | null; due_day: number | null }

const method = (id: string, kind: string, name: string): Method => ({ id, kind, name, provider: "", bank: "", last4: "", closing_day: null, due_day: null })

type Expense = { id: string; name: string }

type Tax = { status: "none" | "monotributo" | "registered"; category: string; fee_cents: number | null; fee_due_day: number | null; fee_in_expenses: boolean; no_income: boolean }

const NO_TAX: Tax = { status: "none", category: "", fee_cents: null, fee_due_day: null, fee_in_expenses: false, no_income: false }

type Setup = { methods?: Method[]; expenses?: Expense[]; tax?: Tax; needsOnboarding?: boolean; meFails?: boolean; finishFails?: boolean; setupHidden?: boolean }

function setup(path: string, { methods = [], expenses = [], tax = NO_TAX, needsOnboarding = true, meFails = false, finishFails = false, setupHidden = false }: Setup = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  let current = methods
  let pendingOnboarding = needsOnboarding
  let hidden = setupHidden
  const calls: { method: string; url: string; body: unknown }[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const verb = init?.method ?? "GET"
    if (verb !== "GET") {
      const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined
      calls.push({ method: verb, url, body })
      if (verb === "POST" && url === "/api/personal/payment-methods") {
        const created = method("new", "cash", "Efectivo")
        current = [...current, created]
        return Response.json(created, { status: 201 })
      }
      if (url === "/api/users/me/onboarding/finish") {
        if (finishFails) return new Response("{}", { status: 500 })
        pendingOnboarding = false
        return new Response(null, { status: 204 })
      }
      if (url === "/api/users/me/setup/hide") {
        hidden = true
        return new Response(null, { status: 204 })
      }
      if (verb === "DELETE") {
        current = current.filter((item) => !url.endsWith(item.id))
        return new Response(null, { status: 204 })
      }
      throw new Error(`Pedido sin mock: ${verb} ${url}`)
    }
    const responses: Record<string, () => Response> = {
      "/_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "/api/users/me": () =>
        meFails
          ? new Response("{}", { status: 500 })
          : Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null, needs_onboarding: pendingOnboarding, setup_hidden: hidden }),
      "/api/households": () => Response.json([]),
      "/api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
      "/api/personal/payment-methods": () => Response.json(current),
      "/api/personal/recurring-expenses": () =>
        Response.json(
          expenses.map((expense) => ({
            ...expense,
            category_id: HOUSING,
            amount_kind: "fixed",
            amount_cents: 42000000,
            currency: "ARS",
            frequency: "monthly",
            starts_on: "2027-01-05",
            next_due_on: "2027-01-05",
            pending_count: 1,
            is_auto_debit: false,
            payment_method_id: null,
          })),
        ),
      "/api/personal/income-sources": () => Response.json([]),
      "/api/personal/tax-profile": () => Response.json(tax),
      "/api/categories": () => Response.json([{ id: HOUSING, slug: "vivienda", name: "Vivienda", icon: "house" }]),
    }
    const respond = responses[url]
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

test("la bienvenida muestra los 3 pasos y el aviso de privacidad", async () => {
  setup("/onboarding")

  expect(await screen.findByRole("heading", { name: "Armemos tu configuración" })).toBeInTheDocument()
  const steps = within(screen.getByRole("main")).getAllByRole("listitem")
  expect(steps.map((step) => step.textContent)).toEqual([
    expect.stringContaining("¿Con qué pagás?"),
    expect.stringContaining("Tus gastos"),
    expect.stringContaining("Tus ingresos"),
  ])
  expect(screen.getByText(/Nunca te pedimos números completos/)).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Empezar" })).toHaveAttribute("href", "/onboarding/payment-methods")
  expect(screen.getByRole("button", { name: "Lo hago después" })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Terminar después" })).toBeInTheDocument()
})

test("el paso 1 pide al menos un medio para continuar y deja saltearlo", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/payment-methods")

  expect(await screen.findByRole("heading", { name: "¿Con qué pagás?" })).toBeInTheDocument()
  expect(screen.getByText("Agregá los medios que más usás. Después podés sumar otros desde Medios de pago.")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled()
  expect(await screen.findByRole("switch", { name: "Pago en efectivo" })).not.toBeChecked()
  expect(await screen.findByRole("link", { name: /Crédito/ })).toHaveAttribute("href", "/onboarding/payment-methods/new?kind=credit_card")

  await user.click(screen.getByRole("button", { name: "Saltear paso" }))
  expect(router.state.location.pathname).toBe("/onboarding/expenses")
})

test("cada card de tipo muestra su título y, abajo, cuántos medios hay cargados", async () => {
  setup("/onboarding/payment-methods", { methods: [method("m1", "account", "Cuenta sueldo"), method("m2", "account", "Cuenta ahorro")] })

  const account = await screen.findByRole("link", { name: /^Cuenta/ })
  expect(within(account).getByText("2 cargadas")).toBeInTheDocument()
  expect(within(screen.getByRole("link", { name: /Billetera/ })).queryByText(/cargada/)).not.toBeInTheDocument()
  expect(screen.getByRole("link", { name: /Crédito/ })).toBeInTheDocument()
})

test("prender el efectivo habilita Continuar", async () => {
  const user = userEvent.setup()
  const { router, calls } = setup("/onboarding/payment-methods")

  await user.click(await screen.findByRole("switch", { name: "Pago en efectivo" }))
  expect(calls[0]).toMatchObject({ method: "POST", body: { kind: "cash" } })
  const next = await screen.findByRole("button", { name: "Continuar" })
  await vi.waitFor(() => expect(next).toBeEnabled())
  await user.click(next)
  expect(router.state.location.pathname).toBe("/onboarding/expenses")
})

test("el alta de un medio se abre sobre el paso con el tipo elegido y vuelve a él", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/payment-methods")

  await user.click(await screen.findByRole("link", { name: /Billetera/ }))
  const dialog = await screen.findByRole("dialog", { name: "Agregar medio de pago" })
  expect(within(dialog).getByRole("tab", { name: "Billetera", selected: true })).toBeInTheDocument()

  await user.click(within(dialog).getByRole("button", { name: "Cancelar" }))
  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/onboarding/payment-methods"))
})

test("un medio ya cargado habilita Continuar y se edita desde el paso", async () => {
  setup("/onboarding/payment-methods", { methods: [method("m1", "account", "Cuenta sueldo")] })

  expect(await screen.findByRole("link", { name: "Editar Cuenta sueldo" })).toHaveAttribute("href", "/onboarding/payment-methods/m1")
  expect(screen.getByRole("button", { name: "Continuar" })).toBeEnabled()
})

test("el paso 2 muestra el tablero bajo Primeros pasos y pide al menos un gasto", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/expenses")

  expect(await screen.findByRole("heading", { name: "Tus gastos" })).toBeInTheDocument()
  expect(screen.getByText(/Empezá por los que se repiten/)).toBeInTheDocument()
  expect(await screen.findByRole("link", { name: "Agregar gasto recurrente" })).toHaveAttribute("href", "/onboarding/expenses/new")
  expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled()

  await user.click(screen.getByRole("link", { name: "Agregar Alquiler" }))
  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  expect(within(dialog).getByLabelText("Nombre")).toHaveValue("Alquiler")

  await user.click(within(dialog).getByRole("button", { name: "Cancelar" }))
  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/onboarding/expenses"))
})

test("con un gasto cargado se puede continuar al paso 3", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/expenses", { expenses: [{ id: "e1", name: "Alquiler" }] })

  await user.click(await screen.findByRole("button", { name: "Opciones de Alquiler" }))
  expect(await screen.findByRole("menuitem", { name: "Editar" })).toHaveAttribute("href", "/onboarding/expenses/e1")
  await user.keyboard("{Escape}")
  await user.click(screen.getByRole("button", { name: "Continuar" }))
  expect(router.state.location.pathname).toBe("/onboarding/income")
})

test("el paso 3 muestra los tipos de ingreso bajo Primeros pasos y pide declarar algo para terminar", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/income")

  expect(await screen.findByRole("heading", { name: "Tus ingresos" })).toBeInTheDocument()
  expect(screen.getByText("Agregá lo que cobrás hoy. Después podés cambiarlo desde Ingresos.")).toBeInTheDocument()
  expect(await screen.findByRole("link", { name: /Sueldo/ })).toHaveAttribute("href", "/onboarding/income/new?kind=salary")
  expect(screen.getByRole("button", { name: "Terminar" })).toBeDisabled()

  await user.click(screen.getByRole("link", { name: /Sueldo/ }))
  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  await user.click(within(dialog).getByRole("button", { name: "Cancelar" }))
  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/onboarding/income"))
})

test("indicar que no hay ingresos propios habilita Terminar y lleva a Listo", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/income", { tax: { ...NO_TAX, no_income: true } })

  const finish = await screen.findByRole("button", { name: "Terminar" })
  await vi.waitFor(() => expect(finish).toBeEnabled())
  await user.click(finish)
  expect(router.state.location.pathname).toBe("/onboarding/done")
})

test("la lista de pasos marca los hechos", async () => {
  setup("/onboarding/expenses", { methods: [method("m1", "account", "Cuenta sueldo")] })

  const steps = within(await screen.findByRole("navigation", { name: "Pasos" }))
  expect(await steps.findByRole("link", { name: /¿Con qué pagás\?.*\(hecho\)/ })).toBeInTheDocument()
  expect(steps.getByRole("link", { name: /Tus gastos/ })).toHaveAttribute("aria-current", "step")
})

test("Lo hago después guarda que terminó y recién ahí va a Inicio", async () => {
  const user = userEvent.setup()
  const { router, calls } = setup("/onboarding")

  await user.click(await screen.findByRole("button", { name: "Lo hago después" }))
  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/personal/home"))
  expect(calls.map((call) => call.url)).toEqual(["/api/users/me/onboarding/finish"])
  // Ya terminó: Inicio no vuelve a mandar a Primeros pasos
  expect(router.state.location.pathname).toBe("/personal/home")
})

test("si falla guardar, Terminar después se queda en el paso y avisa", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/expenses", { finishFails: true })

  await user.click(await screen.findByRole("button", { name: "Terminar después" }))
  expect(await screen.findByText("No pudimos guardar. Probá de nuevo.")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/onboarding/expenses")
})

test("saltear el paso 3 guarda que terminó y muestra Listo con lo pendiente", async () => {
  const user = userEvent.setup()
  const { router, calls } = setup("/onboarding/income", { methods: [method("m1", "account", "Cuenta sueldo")] })

  await user.click(await screen.findByRole("button", { name: "Saltear paso" }))
  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/onboarding/done"))
  expect(calls.map((call) => call.url)).toEqual(["/api/users/me/onboarding/finish"])

  expect(await screen.findByRole("heading", { name: "Todo listo" })).toBeInTheDocument()
  expect(await screen.findByText("Cuenta sueldo")).toBeInTheDocument()
  expect(screen.getAllByText("Pendiente")).toHaveLength(2)
  expect(await screen.findByRole("link", { name: "Editar ¿Con qué pagás?" })).toHaveAttribute("href", "/onboarding/payment-methods")
  expect(screen.getByRole("link", { name: "Completar Tus gastos" })).toHaveAttribute("href", "/onboarding/expenses")
  expect(screen.getByRole("link", { name: "Completar Tus ingresos" })).toHaveAttribute("href", "/onboarding/income")
  expect(screen.getByRole("link", { name: "Confirmar e ir al inicio" })).toHaveAttribute("href", "/personal/home")
})

test("Inicio manda a Primeros pasos cuando la cuenta todavía no los terminó", async () => {
  const { router } = setup("/personal/home")

  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/onboarding"))
})

test("Inicio se muestra si la cuenta ya terminó Primeros pasos", async () => {
  setup("/personal/home", { needsOnboarding: false })
  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
})

test("si falla /users/me se muestra Inicio", async () => {
  setup("/personal/home", { meFails: true })
  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
})

test("Inicio ofrece completar lo que quedó pendiente", async () => {
  setup("/personal/home", { needsOnboarding: false, methods: [method("m1", "account", "Cuenta sueldo")] })

  expect(await screen.findByRole("heading", { name: "Completá tu configuración" })).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Cargá tus gastos" })).toHaveAttribute("href", "/onboarding/expenses")
  expect(screen.getByRole("link", { name: "Contanos qué ingresos tenés" })).toHaveAttribute("href", "/onboarding/income")
  expect(screen.queryByRole("link", { name: "Agregá tus medios de pago" })).not.toBeInTheDocument()
})

test("Inicio no muestra la card si ya está todo declarado", async () => {
  setup("/personal/home", {
    needsOnboarding: false,
    methods: [method("m1", "account", "Cuenta sueldo")],
    expenses: [{ id: "e1", name: "Alquiler" }],
    tax: { ...NO_TAX, no_income: true },
  })

  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  await vi.waitFor(() => expect(screen.queryByRole("heading", { name: "Completá tu configuración" })).not.toBeInTheDocument())
})

test("Listo resume lo cargado en cada paso para repasarlo", async () => {
  setup("/onboarding/done", {
    methods: [method("m1", "account", "Cuenta sueldo"), method("m2", "credit_card", "Visa")],
    expenses: [{ id: "e1", name: "Alquiler" }],
    tax: { ...NO_TAX, status: "monotributo", category: "C" },
  })

  expect(await screen.findByText("Cuenta sueldo y Visa")).toBeInTheDocument()
  expect(screen.getByText("Alquiler")).toBeInTheDocument()
  expect(screen.getByText("Monotributo (categoría C)")).toBeInTheDocument()
  expect(screen.queryByText("Pendiente")).not.toBeInTheDocument()
})

test("Confirmar e ir al inicio muestra el Todo listo y después lleva a Inicio", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/done", { methods: [method("m1", "account", "Cuenta sueldo")] })

  await user.click(await screen.findByRole("link", { name: "Confirmar e ir al inicio" }))
  expect(screen.getByRole("status")).toHaveTextContent("Todo listo")
  expect(router.state.location.pathname).toBe("/onboarding/done")

  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/personal/home"), { timeout: 3000 })
})

test("la pantalla de Todo listo se saltea con Escape", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/done", { methods: [method("m1", "account", "Cuenta sueldo")] })

  await user.click(await screen.findByRole("link", { name: "Confirmar e ir al inicio" }))
  await user.keyboard("{Escape}")
  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/personal/home"), { timeout: 500 })
})

test("No mostrar más oculta la card y no vuelve", async () => {
  const user = userEvent.setup()
  const { calls } = setup("/personal/home", { needsOnboarding: false })

  await user.click(await screen.findByRole("button", { name: "No mostrar más" }))
  await vi.waitFor(() => expect(screen.queryByRole("heading", { name: "Completá tu configuración" })).not.toBeInTheDocument())
  expect(calls.map((call) => call.url)).toEqual(["/api/users/me/setup/hide"])
})

test("la card no aparece si ya se ocultó", async () => {
  setup("/personal/home", { needsOnboarding: false, setupHidden: true })
  expect(await screen.findByRole("heading", { name: "Inicio" })).toBeInTheDocument()
  expect(screen.queryByRole("heading", { name: "Completá tu configuración" })).not.toBeInTheDocument()
})

test("Atrás vuelve al paso anterior y desde el primero a la bienvenida", async () => {
  setup("/onboarding/expenses")
  expect(await screen.findByRole("link", { name: "Atrás" })).toHaveAttribute("href", "/onboarding/payment-methods")
})

test("el primer paso vuelve a la bienvenida", async () => {
  setup("/onboarding/payment-methods")
  expect(await screen.findByRole("link", { name: "Atrás" })).toHaveAttribute("href", "/onboarding")
})
