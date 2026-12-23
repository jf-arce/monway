import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { toast } from "sonner"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import type { components } from "@/api/schema"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

type Recurring = components["schemas"]["RecurringExpenseOut"]

const SERVICES = "c1000000-0000-4000-8000-000000000001"
const ACCOUNT = "a1000000-0000-4000-8000-000000000001"
const LIST = "/personal/expenses/recurring"

const recurring = (changes: Partial<Recurring> = {}): Recurring => ({
  id: "luz",
  name: "Luz",
  category_id: SERVICES,
  amount_kind: "variable",
  amount_cents: 1850000,
  currency: "ARS",
  frequency: "monthly",
  starts_on: "2026-12-14",
  next_due_on: "2026-12-14",
  pending_count: 1,
  is_auto_debit: false,
  payment_method_id: ACCOUNT,
  paid_on: null,
  image_url: null,
  ...changes,
})

const internet = recurring({ id: "internet", name: "Internet", amount_kind: "fixed", is_auto_debit: true, next_due_on: "2026-12-10" })

// El nombre también sale en el resumen: la fila se busca por su menú
const row = (name: string) => screen.getByRole("button", { name: `Opciones de ${name}` }).closest("li")

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 14, 12) })
})

afterEach(() => {
  toast.getToasts().forEach(({ id }) => toast.dismiss(id))
  vi.useRealTimers()
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Totals = components["schemas"]["RecurringSummaryOut"]

const NO_TOTALS: Totals = { pending_ars_cents: 0, pending_usd_cents: 0, paid_ars_cents: 0, paid_usd_cents: 0, missing_amount_count: 0 }

type Setup = { path?: string; expenses?: Recurring[]; rates?: unknown[]; payStatus?: number; totals?: Totals }

function setup({ path = LIST, expenses = [recurring()], rates = [], payStatus = 201, totals = NO_TOTALS }: Setup = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const calls: { method: string; url: string; body: unknown }[] = []
  let current = expenses
  const responses: Record<string, () => unknown> = {
    "/_allauth/browser/v1/auth/session": () => ({ data: { user: { email: "ana@example.com" } } }),
    "/api/users/me": () => ({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
    "/api/households": () => [],
    "/api/personal": () => ({ kind: "personal", name: "Personal", role: null }),
    "/api/categories": () => [{ id: SERVICES, slug: "servicios", name: "Servicios", icon: "zap" }],
    "/api/personal/payment-methods": () => [
      { id: ACCOUNT, kind: "account", name: "Cuenta sueldo", provider: "", bank: "", last4: "", closing_day: null, due_day: null },
    ],
    "/api/personal/recurring-expenses/summary": () => totals,
    "/api/personal/recurring-expenses": () => current,
  }
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const verb = init?.method ?? "GET"
    if (verb !== "GET") {
      calls.push({ method: verb, url, body: init?.body ? JSON.parse(String(init.body)) : undefined })
      if (url.endsWith("/payments")) {
        if (payStatus !== 201) return new Response("{}", { status: payStatus })
        current = current.map((item) => (url.includes(item.id) ? { ...item, next_due_on: "2027-01-14" } : item))
        return Response.json({ id: "pago" }, { status: 201 })
      }
      if (verb === "DELETE") {
        current = expenses
        return new Response(null, { status: 204 })
      }
      const created = recurring({ id: "nuevo" })
      current = [...current, created]
      return Response.json(created, { status: 201 })
    }
    if (url.includes("/fx-rates?")) return Response.json(rates)
    const respond = responses[url]
    if (!respond) throw new Error(`Pedido sin mock: GET ${url}`)
    return Response.json(respond())
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, calls, user: userEvent.setup() }
}

test("marca un pago con otro monto y lo deshace desde el aviso", async () => {
  const { user, calls, router } = setup()

  expect(await screen.findByText("Vence hoy")).toBeInTheDocument()
  await user.click(screen.getByRole("link", { name: "Ya lo pagué: Luz" }))
  const dialog = await screen.findByRole("dialog", { name: "Ya lo pagué" })
  expect(within(dialog).getByText("Luz, vencimiento del 14 dic.")).toBeInTheDocument()
  expect(within(dialog).getByLabelText("Monto")).toHaveValue("18.500")
  expect(within(dialog).queryByLabelText("Categoría")).not.toBeInTheDocument()
  expect(within(dialog).queryByRole("switch")).not.toBeInTheDocument()
  await user.clear(within(dialog).getByLabelText("Monto"))
  await user.type(within(dialog).getByLabelText("Monto"), "20720")
  await user.click(within(dialog).getByRole("button", { name: "Confirmar pago" }))

  expect(await screen.findByText("Pago de Luz guardado")).toBeInTheDocument()
  expect(calls[0]).toMatchObject({
    method: "POST",
    url: "/api/personal/recurring-expenses/luz/payments",
    body: {
      amount_cents: 2072000, currency: "ARS", spent_on: "2026-12-14", due_on: "2026-12-14",
      category_id: SERVICES, payment_method_id: ACCOUNT, note: "Luz",
    },
  })
  await waitFor(() => expect(router.state.location.pathname).toBe(LIST))
  await waitFor(() => expect(row("Luz")).toHaveTextContent("Próximo pago: 14 ene"))

  await user.click(screen.getByRole("button", { name: "Deshacer" }))

  expect(await screen.findByText("El pago volvió a quedar pendiente")).toBeInTheDocument()
  expect(calls[1]).toMatchObject({ method: "DELETE", url: "/api/personal/expenses/pago" })
  expect(await screen.findByText("Vence hoy")).toBeInTheDocument()
})

test("lo vencido se ve como vencido y va primero", async () => {
  setup({ expenses: [recurring({ id: "gas", name: "Gas", next_due_on: "2026-12-17" }), recurring({ next_due_on: "2026-12-10" })] })

  expect(await screen.findByText("Vencido")).toBeInTheDocument()
  expect(row("Luz")).toHaveTextContent("Venció el 10 dic")
  expect(screen.getByText("Vence en 3 días")).toBeInTheDocument()
  const names = screen.getAllByRole("button", { name: /^Opciones de/ }).map((button) => button.getAttribute("aria-label"))
  expect(names).toEqual(["Opciones de Luz", "Opciones de Gas"])
})

test("un débito de monto fijo se confirma con un toque, con la fecha en que se debitó", async () => {
  const { user, calls } = setup({ expenses: [internet] })

  expect(await screen.findByText("¿Se debitó?")).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Otro monto: Internet" })).toHaveAttribute("href", `${LIST}/internet/pay`)
  await user.click(screen.getByRole("button", { name: "Sí, se debitó: Internet" }))

  expect(await screen.findByText("Pago de Internet guardado")).toBeInTheDocument()
  expect(calls[0]?.body).toMatchObject({ amount_cents: 1850000, spent_on: "2026-12-10", due_on: "2026-12-10" })
})

test("un débito de monto variable pide el monto", async () => {
  setup({ expenses: [recurring({ is_auto_debit: true })] })

  expect(await screen.findByRole("link", { name: "Sí, se debitó: Luz" })).toHaveAttribute("href", `${LIST}/luz/pay`)
})

test("un débito en dólares usa la cotización del día, y si no hay avisa", async () => {
  const usd = { ...internet, currency: "USD", amount_cents: 2000 } as const
  const rates = [{ source: "oficial", date: "2026-12-10", sell: "1450.0000" }]
  const { user, calls } = setup({ expenses: [usd], rates })
  await user.click(await screen.findByRole("button", { name: "Sí, se debitó: Internet" }))
  await waitFor(() => expect(calls[0]?.body).toMatchObject({ currency: "USD", fx_rate: 1450, fx_source: "oficial" }))
})

test("sin cotización el débito en dólares no se guarda y avisa", async () => {
  const { user, calls } = setup({ expenses: [{ ...internet, currency: "USD" }] })
  await user.click(await screen.findByRole("button", { name: "Sí, se debitó: Internet" }))

  expect(await screen.findByText(/Probá con Otro monto/)).toBeInTheDocument()
  expect(calls).toEqual([])
})

test("si ese pago ya estaba marcado lo dice", async () => {
  const { user } = setup({ path: `${LIST}/luz/pay`, payStatus: 409 })

  await user.click(await screen.findByRole("button", { name: "Confirmar pago" }))

  expect(await screen.findByText(/Ese pago ya estaba marcado/)).toBeInTheDocument()
})

async function pickDay(user: ReturnType<typeof userEvent.setup>, day: RegExp) {
  await user.click(screen.getByRole("button", { name: "Próximo pago" }))
  await user.click(await screen.findByRole("button", { name: day }))
}

test("si vence hoy, el alta permite agendarlo y pagarlo a la vez", async () => {
  const { user, calls } = setup({ path: `${LIST}/new?suggestion=Luz`, expenses: [] })
  await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  expect(screen.queryByRole("switch", { name: "Ya lo pagué" })).not.toBeInTheDocument()
  await pickDay(user, /14 de diciembre/i)
  await user.click(screen.getByRole("switch", { name: "Ya lo pagué" }))

  // Para darlo por pagado hace falta el monto, aunque cambie cada vez
  await user.click(screen.getByRole("button", { name: "Agregar" }))
  expect(await screen.findByText(/Escribí un importe mayor que 0/)).toBeInTheDocument()
  await user.type(screen.getByLabelText("Monto"), "18500")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText("Pago de Luz guardado")).toBeInTheDocument()
  expect(calls.map(({ url }) => url)).toEqual([
    "/api/personal/recurring-expenses",
    "/api/personal/recurring-expenses/nuevo/payments",
  ])
})

test("cambiar la fecha a otro día quita Ya lo pagué", async () => {
  const { user, calls } = setup({ path: `${LIST}/new?suggestion=Luz`, expenses: [] })
  await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  await pickDay(user, /14 de diciembre/i)
  await user.click(screen.getByRole("switch", { name: "Ya lo pagué" }))
  await pickDay(user, /15 de diciembre/i)
  expect(screen.queryByRole("switch", { name: "Ya lo pagué" })).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText("Gasto agregado")).toBeInTheDocument()
  expect(calls).toHaveLength(1)
})

test("si el pago falla después del alta, el gasto queda agendado y lo avisa", async () => {
  const { user, router } = setup({ path: `${LIST}/new?suggestion=Luz`, expenses: [], payStatus: 500 })
  await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  await pickDay(user, /14 de diciembre/i)
  await user.click(screen.getByRole("switch", { name: "Ya lo pagué" }))
  await user.type(screen.getByLabelText("Monto"), "18500")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText(/no pudimos marcarlo como pagado/)).toBeInTheDocument()
  await waitFor(() => expect(router.state.location.pathname).toBe(LIST))
})

test("el resumen muestra lo pagado del mes, lo que falta, los dólares aparte y los gastos sin monto", async () => {
  setup({
    expenses: [recurring({ next_due_on: "2026-12-10" })],
    totals: { pending_ars_cents: 1850000, pending_usd_cents: 1500, paid_ars_cents: 500000, paid_usd_cents: 0, missing_amount_count: 1 },
  })

  const summary = await screen.findByRole("region", { name: "Resumen del mes" })
  expect(summary).toHaveTextContent("Pagado$ 5.000 de $ 23.500 y US$ 15")
  expect(summary).toHaveTextContent("Próximo pagoLuzVenció el 10 dic · $ 18.500")
  expect(within(summary).getByRole("progressbar", { name: "Pagado del mes" })).toHaveAttribute("aria-valuenow", "21")
  expect(summary).toHaveTextContent("1 gasto sin monto no está sumado")
})
