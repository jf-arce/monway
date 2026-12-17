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

type Setup = { methods?: Method[]; expenses?: Expense[]; tax?: Tax }

function setup(path: string, { methods = [], expenses = [], tax = NO_TAX }: Setup = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  let current = methods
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
      if (verb === "DELETE") {
        current = current.filter((item) => !url.endsWith(item.id))
        return new Response(null, { status: 204 })
      }
      throw new Error(`Pedido sin mock: ${verb} ${url}`)
    }
    const responses: Record<string, () => Response> = {
      "/_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "/api/users/me": () =>
        Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null, needs_onboarding: true, setup_hidden: false }),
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
  expect(screen.getByRole("link", { name: "Lo hago después" })).toHaveAttribute("href", "/personal/home")
  expect(screen.getByRole("link", { name: "Terminar después" })).toHaveAttribute("href", "/personal/home")
})

test("el paso 1 pide al menos un medio para continuar y deja saltearlo", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/payment-methods")

  expect(await screen.findByRole("heading", { name: "¿Con qué pagás?" })).toBeInTheDocument()
  expect(screen.getByText("Agregá los medios que más usás. Después podés sumar otros desde Más.")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled()
  expect(await screen.findByRole("switch", { name: "Pago en efectivo" })).not.toBeChecked()
  expect(await screen.findByRole("link", { name: /Tarjeta de crédito/ })).toHaveAttribute("href", "/onboarding/payment-methods/new?kind=credit_card")

  await user.click(screen.getByRole("button", { name: "Saltear paso" }))
  expect(router.state.location.pathname).toBe("/onboarding/expenses")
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
  expect(await screen.findByRole("link", { name: "Agregar gasto" })).toHaveAttribute("href", "/onboarding/expenses/new")
  expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled()

  await user.click(screen.getByRole("link", { name: "Agregar Alquiler" }))
  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto" })
  expect(within(dialog).getByLabelText("Nombre")).toHaveValue("Alquiler")

  await user.click(within(dialog).getByRole("button", { name: "Cancelar" }))
  await vi.waitFor(() => expect(router.state.location.pathname).toBe("/onboarding/expenses"))
})

test("con un gasto cargado se puede continuar al paso 3", async () => {
  const user = userEvent.setup()
  const { router } = setup("/onboarding/expenses", { expenses: [{ id: "e1", name: "Alquiler" }] })

  expect(await screen.findByRole("link", { name: "Editar Alquiler" })).toHaveAttribute("href", "/onboarding/expenses/e1")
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
