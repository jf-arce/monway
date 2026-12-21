import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

const HOUSEHOLD_ID = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"
const HOUSING = "c1000000-0000-4000-8000-000000000001"
const UTILITIES = "c1000000-0000-4000-8000-000000000002"
const ACCOUNT = "a1000000-0000-4000-8000-000000000001"
const CASH = "a1000000-0000-4000-8000-000000000002"

type Expense = {
  id: string
  name: string
  category_id: string
  amount_kind: "fixed" | "variable"
  amount_cents: number | null
  currency: "ARS" | "USD"
  frequency: string
  starts_on: string
  next_due_on: string
  is_auto_debit: boolean
  payment_method_id: string | null
}

const expense = (id: string, name: string, extra: Partial<Expense> = {}): Expense => ({
  id,
  name,
  category_id: HOUSING,
  amount_kind: "fixed",
  amount_cents: 42000000,
  currency: "ARS",
  frequency: "monthly",
  starts_on: "2027-01-05",
  next_due_on: "2027-01-05",
  is_auto_debit: false,
  payment_method_id: null,
  ...extra,
})

beforeEach(() => {
  // Solo la fecha: con los timers falsos de todo, las consultas no resuelven
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 14) })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

function setup({ expenses = [], path = "/personal/expenses", listFails = false }: { expenses?: Expense[]; path?: string; listFails?: boolean } = {}) {
  let failing = listFails
  queryClient.setDefaultOptions({ queries: { retry: false } })
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([]),
      "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
      "GET /api/personal/recurring-expenses": () => (failing ? new Response("{}", { status: 500 }) : Response.json(expenses)),
      "GET /api/categories": () =>
        Response.json([
          { id: HOUSING, slug: "vivienda", name: "Vivienda", icon: "house" },
          { id: UTILITIES, slug: "servicios", name: "Servicios", icon: "zap" },
        ]),
      "GET /api/personal/payment-methods": () =>
        Response.json([
          { id: ACCOUNT, kind: "account", name: "Cuenta sueldo", provider: "", bank: "", last4: "", closing_day: null, due_day: null },
          { id: CASH, kind: "cash", name: "Efectivo", provider: "", bank: "", last4: "", closing_day: null, due_day: null },
        ]),
      [`GET /api/households/${HOUSEHOLD_ID}`]: () => Response.json({ kind: "household", name: "Casa", role: "owner" }),
    }
    const respond = responses[`${init?.method ?? "GET"} ${url}`]
    if (!respond) throw new Error(`Pedido sin mock: ${init?.method ?? "GET"} ${url}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, recover: () => (failing = false) }
}

test.each([
  ["/personal/expenses", "Todavía no cargaste gastos fijos", "Agregar gasto fijo", ["Alquiler", "Internet"], "Luz"],
  ["/personal/expenses/variable", "Todavía no cargaste gastos variables", "Agregar gasto variable", ["Luz", "Gas", "Agua"], "Alquiler"],
])("sin gastos, %s ofrece agregar uno y sus sugerencias", async (path, empty, add, suggestions, other) => {
  setup({ path })

  expect(await screen.findByText(empty)).toBeInTheDocument()
  expect(screen.getByRole("link", { name: add })).toHaveAttribute("href", `${path}/new`)
  for (const name of suggestions) {
    expect(screen.getByRole("link", { name: `Agregar ${name}` })).toHaveAttribute("href", `${path}/new?suggestion=${name}`)
  }
  expect(screen.queryByRole("link", { name: `Agregar ${other}` })).not.toBeInTheDocument()
})

test("Fijos muestra cada gasto con su monto, frecuencia, próximo pago y medio", async () => {
  setup({
    expenses: [
      expense("1", "Alquiler", { payment_method_id: ACCOUNT, is_auto_debit: true }),
      expense("2", "Luz", { amount_kind: "variable" }),
      expense("3", "Hosting", { amount_cents: 1500, currency: "USD" }),
    ],
  })

  expect(await screen.findByText("2 gastos")).toBeInTheDocument()
  const rent = screen.getByRole("link", { name: "Editar Alquiler" })
  expect(rent).toHaveAttribute("href", "/personal/expenses/1")
  expect(within(rent).getByText("$ 420.000")).toBeInTheDocument()
  expect(within(rent).getByText("Mensual · Próximo pago: 5 ene 2027")).toBeInTheDocument()
  expect(within(rent).getByText("Cuenta sueldo")).toBeInTheDocument()
  expect(within(rent).getByText("Se debita solo")).toBeInTheDocument()

  expect(within(screen.getByRole("link", { name: "Editar Hosting" })).getByText("US$ 15")).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Editar Luz" })).not.toBeInTheDocument()
})

test("Variables muestra el último monto, o Variable si no hay", async () => {
  setup({
    path: "/personal/expenses/variable",
    expenses: [
      expense("1", "Alquiler"),
      expense("2", "Luz", { category_id: UTILITIES, amount_kind: "variable", amount_cents: null, frequency: "bimonthly", next_due_on: "2026-12-20" }),
      expense("3", "Gas", { amount_kind: "variable", amount_cents: 1850000 }),
    ],
  })

  expect(await screen.findByText("2 gastos")).toBeInTheDocument()
  const light = screen.getByRole("link", { name: "Editar Luz" })
  expect(light).toHaveAttribute("href", "/personal/expenses/variable/2")
  expect(within(light).getByText("Variable")).toBeInTheDocument()
  expect(within(light).getByText("Bimestral · Próximo pago: 20 dic")).toBeInTheDocument()
  expect(within(light).getByText("Sin medio de pago")).toBeInTheDocument()
  expect(within(light).queryByText("Se debita solo")).not.toBeInTheDocument()
  expect(within(screen.getByRole("link", { name: "Editar Gas" })).getByText("Último: $ 18.500")).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Editar Alquiler" })).not.toBeInTheDocument()
})

test("las sugerencias ya agregadas desaparecen, sin importar tildes ni mayúsculas", async () => {
  setup({ expenses: [expense("1", "alquiler"), expense("2", "Cuota del colegio")] })

  expect(await screen.findByText("2 gastos")).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Agregar Alquiler" })).not.toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Agregar Cuota del colegio" })).not.toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Agregar Internet" })).toBeInTheDocument()
})

test("la card para agregar va primera", async () => {
  setup({ expenses: [expense("1", "Alquiler")] })

  await screen.findByText("1 gasto")
  const items = screen.getAllByRole("link", { name: /Agregar gasto fijo|Editar Alquiler/ })
  expect(items[0]).toHaveAccessibleName("Agregar gasto fijo")
})

test("si falla la carga ofrece reintentar", async () => {
  const user = userEvent.setup()
  const { recover } = setup({ listFails: true, expenses: [expense("1", "Alquiler")] })

  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar tus gastos.")
  recover()
  await user.click(screen.getByRole("button", { name: "Reintentar" }))
  expect(await screen.findByText("1 gasto")).toBeInTheDocument()
})

test("bajo un hogar la pantalla sigue vacía", async () => {
  setup({ path: `/households/${HOUSEHOLD_ID}/expenses` })

  expect(await screen.findByRole("heading", { name: "Gastos" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Agregar gasto fijo" })).not.toBeInTheDocument()
})
