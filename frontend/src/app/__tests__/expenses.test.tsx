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
  pending_count: number
  is_auto_debit: boolean
  payment_method_id: string | null
  paid_on: string | null
  image_url: string | null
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
  pending_count: 1,
  is_auto_debit: false,
  payment_method_id: null,
  paid_on: null,
  image_url: null,
  ...extra,
})

// El nombre también sale en el resumen: la fila se busca por su menú
const row = (name: string) => screen.getByRole("button", { name: `Opciones de ${name}` }).closest("li")
const findRow = async (name: string) => (await screen.findByRole("button", { name: `Opciones de ${name}` })).closest("li")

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

function setup({ expenses = [], path = "/personal/expenses/recurring", listFails = false }: { expenses?: Expense[]; path?: string; listFails?: boolean } = {}) {
  let failing = listFails
  queryClient.setDefaultOptions({ queries: { retry: false } })
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([]),
      "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
      "GET /api/personal/recurring-expenses/summary": () => Response.json({ pending_ars_cents: 0, pending_usd_cents: 0, paid_ars_cents: 0, paid_usd_cents: 0, missing_amount_count: 0 }),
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

test("sin gastos ofrece agregar uno y todas las sugerencias", async () => {
  setup()

  expect(await screen.findByText("Todavía no cargaste gastos recurrentes")).toBeInTheDocument()
  const path = "/personal/expenses/recurring/new"
  expect(within(screen.getByRole("main")).getByRole("link", { name: "Cargar gasto" })).toHaveAttribute("href", path)
  for (const name of ["Alquiler", "Internet", "Luz", "Gas"]) {
    expect(screen.getByRole("link", { name: `Agregar ${name}` })).toHaveAttribute("href", `${path}?suggestion=${name}`)
  }
})

test("Recurrentes muestra cada gasto con su monto, frecuencia, próximo pago y medio", async () => {
  setup({
    expenses: [
      expense("1", "Alquiler", { payment_method_id: ACCOUNT, is_auto_debit: true }),
      expense("3", "Hosting", { amount_cents: 1500, currency: "USD" }),
    ],
  })

  const next = await screen.findByRole("region", { name: "Próximo mes" })
  const rent = within(next).getByText("Alquiler").closest("li")
  expect(rent).toHaveTextContent("$ 420.000")
  expect(rent).toHaveTextContent("Se debita el 5 ene·Cuenta sueldo")
  expect(rent).not.toHaveTextContent("Mensual")
  expect(within(next).getByText("Hosting").closest("li")).toHaveTextContent("US$ 15")
})

test("agrupa por estado y atenúa lo ya pagado con la fecha del pago", async () => {
  setup({
    expenses: [
      expense("1", "Luz", { next_due_on: "2026-12-10" }),
      expense("2", "Gas", { next_due_on: "2026-12-28" }),
      expense("3", "Internet", { next_due_on: "2027-01-05", paid_on: "2026-12-05" }),
      expense("4", "Alquiler"),
    ],
  })

  expect(within(await screen.findByRole("region", { name: "Para pagar ahora" })).getByText("Luz")).toBeInTheDocument()
  expect(within(screen.getByRole("region", { name: "Más adelante este mes" })).getByText("Gas")).toBeInTheDocument()
  const paid = screen.getByRole("region", { name: "Ya pagado" })
  expect(within(paid).getByText("Internet").closest("li")).toHaveTextContent("Pagado · 5 dic")
  expect(within(paid).queryByRole("link", { name: /Ya lo pagué/ })).not.toBeInTheDocument()
  // Lo del mes que viene se ve sin abrir nada
  expect(screen.queryByRole("button", { name: /Próximo mes/ })).not.toBeInTheDocument()
  expect(within(screen.getByRole("region", { name: "Próximo mes" })).getByText("Alquiler")).toBeInTheDocument()
})

test("si el monto cambia muestra el último, o Monto variable si no hay", async () => {
  setup({
    path: "/personal/expenses/recurring",
    expenses: [
      expense("2", "Luz", { category_id: UTILITIES, amount_kind: "variable", amount_cents: null, frequency: "bimonthly", next_due_on: "2026-12-20" }),
      expense("3", "Gas", { amount_kind: "variable", amount_cents: 1850000 }),
    ],
  })

  const light = await findRow("Luz")
  expect(light).toHaveTextContent("Monto variable")
  expect(light).toHaveTextContent("Próximo pago: 20 dic")
  expect(light).toHaveTextContent("Sin medio de pago")
  expect(light).toHaveTextContent("Bimestral")
  expect(row("Gas")).toHaveTextContent("Último monto")
})

test("con gastos sugiere 6 y el resto con Ver más, sin las ya agregadas, sin importar tildes ni mayúsculas", async () => {
  const user = userEvent.setup()
  setup({ expenses: [expense("1", "alquiler"), expense("2", "Cuota del colegio")] })

  const block = await screen.findByRole("region", { name: "¿Te falta alguno?" })
  expect(within(block).getAllByRole("link")).toHaveLength(6)
  expect(within(block).getByRole("link", { name: "Agregar Internet" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Agregar Terapia" })).not.toBeInTheDocument()

  const more = within(block).getByRole("button", { name: "Ver más" })
  expect(more).toHaveAttribute("aria-expanded", "false")
  await user.click(more)

  expect(within(block).getByRole("button", { name: "Ver menos" })).toHaveAttribute("aria-expanded", "true")
  expect(within(block).getByRole("link", { name: "Agregar Terapia" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Agregar Alquiler" })).not.toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Agregar Cuota del colegio" })).not.toBeInTheDocument()
})

test("con gastos, agregar pasa de la card punteada a un botón, y cada fila tiene su menú", async () => {
  const user = userEvent.setup()
  setup({ expenses: [expense("1", "Alquiler")] })

  await findRow("Alquiler")
  expect(within(screen.getByRole("main")).getAllByRole("link", { name: "Cargar gasto" })).toHaveLength(1)
  expect(screen.queryByRole("link", { name: /Editar/ })).not.toBeInTheDocument()

  await user.click(screen.getByRole("button", { name: "Opciones de Alquiler" }))
  expect(await screen.findByRole("menuitem", { name: "Editar" })).toHaveAttribute("href", "/personal/expenses/recurring/1")
  expect(screen.getByRole("menuitem", { name: "Eliminar" })).toBeInTheDocument()
  expect(screen.queryByRole("menuitem", { name: "Ya lo pagué" })).not.toBeInTheDocument()
})

test("si falla la carga ofrece reintentar", async () => {
  const user = userEvent.setup()
  const { recover } = setup({ listFails: true, expenses: [expense("1", "Alquiler")] })

  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar tus gastos.")
  recover()
  await user.click(screen.getByRole("button", { name: "Reintentar" }))
  expect(await findRow("Alquiler")).toBeInTheDocument()
})

test("bajo un hogar la pantalla sigue vacía", async () => {
  setup({ path: `/households/${HOUSEHOLD_ID}/expenses` })

  expect(await screen.findByRole("heading", { name: "Gastos" })).toBeInTheDocument()
  expect(within(screen.getByRole("main")).queryByRole("link", { name: "Cargar gasto" })).not.toBeInTheDocument()
})

test("separa lo que vence después del mes que viene y solo totaliza los grupos de este mes con más de un gasto", async () => {
  setup({
    expenses: [
      expense("1", "Luz", { next_due_on: "2026-12-20" }),
      expense("2", "Gas", { next_due_on: "2026-12-28" }),
      expense("3", "Alquiler"),
      expense("4", "Internet"),
      expense("5", "Seguro del auto", { frequency: "annual", next_due_on: "2027-06-05" }),
    ],
  })

  const later = await screen.findByRole("region", { name: "Más adelante este mes" })
  expect(within(later).getByRole("heading")).toHaveTextContent("Más adelante este mes$ 840.000")
  expect(within(screen.getByRole("region", { name: "Próximo mes" })).getByRole("heading")).toHaveTextContent(/^Próximo mes$/)
  const beyond = screen.getByRole("region", { name: "Más adelante" })
  expect(within(beyond).getByRole("heading")).toHaveTextContent(/^Más adelante$/)
  expect(within(beyond).getByText("Seguro del auto").closest("li")).toHaveTextContent("5 jun")
  expect(within(beyond).queryByRole("link", { name: /Ya lo pagué/ })).not.toBeInTheDocument()
})
