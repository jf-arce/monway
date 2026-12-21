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
import { MOBILE_WIDTH, setViewportWidth } from "@/testing/viewport"

type Expense = components["schemas"]["MonthExpenseOut"]
type Member = components["schemas"]["MemberOut"]

const SUPER = "c1000000-0000-4000-8000-000000000001"
const HEALTH = "c1000000-0000-4000-8000-000000000002"
const VISA = "a1000000-0000-4000-8000-000000000001"
const CASH = "a1000000-0000-4000-8000-000000000002"
const CASA = "/households/casa"

const visa = { id: VISA, kind: "credit_card", name: "Visa", provider: "", bank: "" } as const
const cash = { id: CASH, kind: "cash", name: "Efectivo", provider: "", bank: "" } as const

const expense = (id: string, changes: Partial<Expense> = {}): Expense => ({
  id,
  amount_cents: 1250000,
  currency: "ARS",
  fx_rate: null,
  fx_source: null,
  amount_ars_cents: 1250000,
  category_id: SUPER,
  spent_on: "2026-12-07",
  note: "",
  is_one_off: false,
  is_recurring_payment: false,
  payment_method: null,
  installments: null,
  paid_by: null,
  is_mine: true,
  can_edit: true,
  installment: null,
  month_cents: changes.amount_cents ?? 1250000,
  month_ars_cents: changes.amount_ars_cents ?? 1250000,
  ...changes,
})

const member = (id: string, name: string, changes: Partial<Member> = {}): Member => ({
  id: `m-${id}`,
  user_id: id,
  name,
  email: `${id}@example.com`,
  avatar_url: null,
  role: "member",
  status: "active",
  is_me: false,
  email_verified: null,
  ...changes,
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 7, 12) })
})

afterEach(() => {
  // Los avisos con Deshacer duran más que un test y pasarían al siguiente
  toast.getToasts().forEach(({ id }) => toast.dismiss(id))
  vi.useRealTimers()
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Setup = {
  path?: string
  expenses?: Expense[]
  previous?: Expense[]
  households?: { id: string; name: string; role: string }[]
  rates?: unknown[]
  respond?: (verb: string) => Response | undefined
}

function setup({ path = "/personal/expenses", expenses = [], previous, households = [], rates = [], respond }: Setup = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const calls: { method: string; url: string; body: unknown }[] = []
  const gets: string[] = []
  let current = expenses
  const household = households[0]
  const responses: Record<string, () => unknown> = {
    "/_allauth/browser/v1/auth/session": () => ({ data: { user: { email: "ana@example.com" } } }),
    "/api/users/me": () => ({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
    "/api/households": () => households.map((item) => ({ ...item, color: "#3DDC84", member_count: 2 })),
    "/api/personal": () => ({ kind: "personal", name: "Personal", role: null }),
    "/api/households/casa": () => ({ kind: "household", name: "Casa", role: household?.role }),
    "/api/households/casa/members": () => [
      member("ana", "Ana Paz", { is_me: true }),
      member("martin", "Martín Gil"),
      member("nora", "Nora", { status: "pending" }),
    ],
    "/api/categories": () => [
      { id: SUPER, slug: "supermercado", name: "Supermercado", icon: "shopping-cart" },
      { id: HEALTH, slug: "salud", name: "Salud", icon: "heart-pulse" },
    ],
    "/api/personal/payment-methods": () => [visa, cash].map((item) => ({ ...item, last4: "", closing_day: null, due_day: null })),
    "/api/personal/recurring-expenses/summary": () => ({ pending_ars_cents: 0, pending_usd_cents: 0, paid_ars_cents: 0, paid_usd_cents: 0, missing_amount_count: 0 }),
    "/api/personal/recurring-expenses": () => [],
  }
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const verb = init?.method ?? "GET"
    if (verb !== "GET") {
      calls.push({ method: verb, url, body: init?.body ? JSON.parse(String(init.body)) : undefined })
      const custom = respond?.(verb)
      if (custom) return custom
      if (verb === "DELETE" || url.endsWith("/move")) {
        current = current.filter((item) => !url.includes(item.id))
        return new Response(null, { status: 204 })
      }
      if (verb === "PATCH") return Response.json(current[0])
      const created = expense("nuevo")
      current = [created, ...current]
      return Response.json(created, { status: 201 })
    }
    gets.push(url)
    if (url.includes("/fx-rates?")) return Response.json(rates)
    if (previous && url.includes("/expenses?month=2026-11")) {
      return Response.json({ expenses: previous, total_ars_cents: 0, today_ars_cents: null })
    }
    if (url.includes("/expenses?month=")) {
      return Response.json({
        expenses: current,
        total_ars_cents: current.reduce((sum, item) => sum + item.month_ars_cents, 0),
        today_ars_cents: 0,
      })
    }
    const detail = /\/expenses\/([^/?]+)$/.exec(url)?.[1]
    if (detail) {
      const found = current.find((item) => item.id === detail)
      return found ? Response.json(found) : new Response("{}", { status: 404 })
    }
    const respondTo = responses[url]
    if (!respondTo) throw new Error(`Pedido sin mock: GET ${url}`)
    return Response.json(respondTo())
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, calls, gets, user: userEvent.setup() }
}

async function choose(user: ReturnType<typeof userEvent.setup>, field: RegExp | string, option: string) {
  await user.click(screen.getByRole("combobox", { name: field }))
  await user.click(await screen.findByRole("option", { name: option }))
}

const text = (content: string) => (_: string, node: Element | null) => node?.textContent?.replace(/\s/g, " ") === content

test("carga un gasto sobre la pantalla en la que estaba y lo deshace desde el aviso", async () => {
  const { user, calls, router } = setup({ path: "/personal/home" })

  await user.click(await screen.findByRole("link", { name: "Cargar gasto" }))
  await user.click(await screen.findByRole("link", { name: /^Gasto del día a día/ }))
  const dialog = await screen.findByRole("dialog", { name: "Cargar gasto del día a día" })
  await user.type(within(dialog).getByLabelText("Monto"), "12500")
  await choose(user, "Categoría", "Supermercado")
  await user.click(within(dialog).getByRole("button", { name: "Guardar gasto" }))

  expect(await screen.findByText("Guardado en Personal")).toBeInTheDocument()
  expect(calls[0]).toMatchObject({
    method: "POST",
    url: "/api/personal/expenses",
    body: { amount_cents: 1250000, currency: "ARS", category_id: SUPER, spent_on: "2026-12-07", installments: null, paid_by_id: null, is_one_off: false },
  })
  await waitFor(() => expect(router.state.location.search).toBe(""))
  expect(router.state.location.pathname).toBe("/personal/home")

  await user.click(screen.getByRole("button", { name: "Deshacer" }))

  expect(await screen.findByText("Gasto eliminado")).toBeInTheDocument()
  expect(calls[1]).toMatchObject({ method: "DELETE", url: "/api/personal/expenses/nuevo" })
})

test("sin monto ni categoría no guarda y marca los dos", async () => {
  const { user, calls } = setup({ path: "/personal/home?new=daily" })

  await user.click(await screen.findByRole("button", { name: "Guardar gasto" }))

  expect(await screen.findByText(/Escribí un importe mayor que 0/)).toBeInTheDocument()
  expect(screen.getByText("Elegí una categoría.")).toBeInTheDocument()
  expect(calls).toEqual([])
})

test("si guardar falla, el diálogo queda abierto y reintentar manda el mismo identificador", async () => {
  let fails = true
  const { user, calls } = setup({
    path: "/personal/home?new=daily",
    respond: () => (fails ? new Response("{}", { status: 500 }) : undefined),
  })
  await user.type(await screen.findByLabelText("Monto"), "100")
  await choose(user, "Categoría", "Salud")
  await user.click(screen.getByRole("button", { name: "Guardar gasto" }))
  expect(await screen.findByText(/No pudimos conectarnos/)).toBeInTheDocument()

  fails = false
  await user.click(screen.getByRole("button", { name: "Guardar gasto" }))

  expect(await screen.findByText("Guardado en Personal")).toBeInTheDocument()
  expect(calls[0]?.body).toMatchObject({ client_id: expect.stringMatching(/.+/) })
  expect(calls[1]?.body).toEqual(calls[0]?.body)
})

test("las cuotas aparecen solo con tarjeta de crédito", async () => {
  const { user, calls } = setup({ path: "/personal/home?new=daily" })
  await user.type(await screen.findByLabelText("Monto"), "540000")
  await choose(user, "Categoría", "Salud")
  expect(screen.queryByLabelText("Cuotas")).not.toBeInTheDocument()

  await choose(user, "Medio de pago", "Visa")
  await user.clear(screen.getByLabelText("Cuotas"))
  await user.type(screen.getByLabelText("Cuotas"), "12")
  expect(screen.getByText(text("12 cuotas de $ 45.000"))).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Guardar gasto" }))

  await waitFor(() => expect(calls[0]?.body).toMatchObject({ payment_method_id: VISA, installments: 12 }))
})

const RATES = [
  { source: "oficial", date: "2026-12-04", sell: "1450.0000" },
  { source: "tarjeta", date: "2026-12-04", sell: "1885.0000" },
]

test("en dólares sugiere la cotización según el medio y se puede corregir", async () => {
  const { user, calls } = setup({ path: "/personal/home?new=daily", rates: RATES })
  await user.type(await screen.findByLabelText("Monto"), "20")
  await choose(user, "Categoría", "Salud")
  await choose(user, "Moneda", "Dólares")

  await waitFor(() => expect(screen.getByLabelText("Cotización")).toHaveValue("1.450"))
  await choose(user, "Medio de pago", "Visa")
  expect(screen.getByLabelText("Cotización")).toHaveValue("1.885")
  expect(screen.getByText(text("Tarjeta, del 4 dic · Son $ 37.700"))).toBeInTheDocument()

  await user.clear(screen.getByLabelText("Cotización"))
  await user.type(screen.getByLabelText("Cotización"), "1500")
  await user.click(screen.getByRole("button", { name: "Guardar gasto" }))

  await waitFor(() =>
    expect(calls[0]?.body).toMatchObject({ currency: "USD", amount_cents: 2000, fx_rate: 1500, fx_source: "manual" }),
  )
})

test("guarda la cotización sugerida con su fuente", async () => {
  const first = setup({ path: "/personal/home?new=daily", rates: RATES })
  await first.user.type(await screen.findByLabelText("Monto"), "20")
  await choose(first.user, "Categoría", "Salud")
  await choose(first.user, "Moneda", "Dólares")
  await waitFor(() => expect(screen.getByLabelText("Cotización")).toHaveValue("1.450"))
  await first.user.click(screen.getByRole("button", { name: "Guardar gasto" }))
  await waitFor(() => expect(first.calls[0]?.body).toMatchObject({ fx_rate: 1450, fx_source: "oficial" }))
})

test("sin cotización de ese día la pide a mano", async () => {
  const { user, calls } = setup({ path: "/personal/home?new=daily" })
  await user.type(await screen.findByLabelText("Monto"), "20")
  await choose(user, "Categoría", "Salud")
  await choose(user, "Moneda", "Dólares")
  expect(await screen.findByText(/No tenemos la cotización/)).toBeInTheDocument()

  await user.click(screen.getByRole("button", { name: "Guardar gasto" }))

  expect(await screen.findByText(/Escribí la cotización del dólar/)).toBeInTheDocument()
  expect(calls).toEqual([])
})

const MEMBER = [{ id: "casa", name: "Casa", role: "member" }]

test("el + en Personal ofrece los dos tipos sobre la pantalla actual", async () => {
  const { router } = setup({ path: "/personal/home?new=expense" })

  const dialog = await screen.findByRole("dialog", { name: "¿Qué gasto querés cargar?" })
  for (const [label, kind] of [["Gasto del día a día", "daily"], ["Gasto recurrente", "recurring"]]) {
    expect(within(dialog).getByRole("link", { name: new RegExp(`^${label}`) })).toHaveAttribute("href", `/personal/home?new=${kind}`)
  }
  expect(router.state.location.pathname).toBe("/personal/home")
})

test("elegir Gasto recurrente abre su alta", async () => {
  const { user, router } = setup({ path: "/personal/home?new=expense" })

  await user.click(await screen.findByRole("link", { name: /^Gasto recurrente/ }))
  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  expect(within(dialog).getByRole("switch", { name: "El monto cambia en cada pago" })).not.toBeChecked()

  await user.click(within(dialog).getByRole("button", { name: "Cancelar" }))
  await waitFor(() => expect(router.state.location.search).toBe(""))
  expect(router.state.location.pathname).toBe("/personal/home")
})

test("en un hogar el + va directo al gasto del día a día", async () => {
  setup({ path: `${CASA}/home?new=expense`, households: MEMBER })

  expect(await screen.findByRole("dialog", { name: "Cargar gasto" })).toBeInTheDocument()
  expect(screen.queryByRole("dialog", { name: "¿Qué gasto querés cargar?" })).not.toBeInTheDocument()
})

test("en un hogar se elige quién pagó, y si fue otra persona el gasto va sin medio", async () => {
  const { user, calls } = setup({ path: `${CASA}/home?new=expense`, households: MEMBER })
  await user.type(await screen.findByLabelText("Monto"), "100")
  await choose(user, "Categoría", "Salud")
  await choose(user, "Medio de pago", "Visa")
  expect(screen.getByText("Los demás miembros del hogar lo van a ver.")).toBeInTheDocument()

  await user.click(screen.getByRole("combobox", { name: "Quién pagó" }))
  expect(screen.queryByRole("option", { name: "Nora" })).not.toBeInTheDocument()
  await user.click(await screen.findByRole("option", { name: "Martín Gil" }))
  expect(screen.queryByLabelText("Medio de pago")).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Guardar gasto" }))

  expect(await screen.findByText("Guardado en Casa")).toBeInTheDocument()
  expect(calls[0]).toMatchObject({
    url: "/api/households/casa/expenses",
    body: { paid_by_id: "martin", payment_method_id: null, installments: null },
  })
})

test.each([
  ["/personal/expenses/recurring", "Los servicios, alquileres y suscripciones que se repiten."],
  ["/personal/expenses", "Las compras y los pagos que hiciste este mes."],
  [`${CASA}/expenses`, "Las compras y los pagos que hiciste este mes."],
])("%s explica qué se carga ahí", async (path, hint) => {
  setup({ path, households: MEMBER })

  expect(await screen.findByText(hint)).toBeInTheDocument()
})

test("Día a día tiene su botón, que abre el alta sin preguntar el tipo", async () => {
  const { user } = setup()

  await user.click(await within(await screen.findByRole("main")).findByRole("link", { name: "Cargar gasto" }))

  expect(await screen.findByRole("dialog", { name: "Cargar gasto del día a día" })).toBeInTheDocument()
  expect(screen.queryByRole("dialog", { name: "¿Qué gasto querés cargar?" })).not.toBeInTheDocument()
})

test("con solo lectura, la URL de cargar gasto no abre nada", async () => {
  setup({ path: `${CASA}/expenses?new=expense`, households: [{ id: "casa", name: "Casa", role: "viewer" }] })

  expect(await screen.findByText("Todavía no cargaste gastos este mes")).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole("link", { name: "Cargar gasto" })).not.toBeInTheDocument())
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
})

test("Día a día muestra los totales, los días y las cuotas de compras anteriores", async () => {
  setup({
    expenses: [
      expense("a", { note: "Coto" }),
      expense("b", { spent_on: "2026-09-15", installment: 4, installments: 12, month_cents: 100, month_ars_cents: 100, payment_method: visa }),
    ],
  })

  const today = await screen.findByRole("rowgroup", { name: "Hoy" })
  expect(within(today).getByRole("link", { name: "Coto" })).toHaveAttribute("href", "/personal/expenses/a")
  const installments = screen.getByRole("rowgroup", { name: "Cuotas de compras anteriores" })
  expect(within(installments).getByRole("row", { name: /Cuota 4 de 12.*Visa/ })).toBeInTheDocument()
  const summary = screen.getByRole("region", { name: "Resumen del mes" })
  expect(within(summary).getByText(text("$ 12.501"), { selector: "dd" })).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Ver meses anteriores" })).toHaveAttribute("href", "/personal/transactions?month=2026-11")
})

test("compara con el mes pasado y filtra por la categoría que subió", async () => {
  const { user } = setup({
    expenses: [expense("a", { note: "Coto" }), expense("f", { note: "Farmacia", category_id: HEALTH })],
    previous: [expense("p", { spent_on: "2026-11-03" })],
  })

  const summary = await screen.findByRole("region", { name: "Resumen del mes" })
  expect(summary).toHaveTextContent(/más.*que el mes pasado a esta altura/)
  await user.click(within(summary).getByRole("button", { name: /^Salud: .* más$/ }))

  expect(screen.getByRole("link", { name: "Farmacia" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Coto" })).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Ver todos" }))
  expect(screen.getByRole("link", { name: "Coto" })).toBeInTheDocument()
})

test("Inicio resume lo gastado y los últimos gastos", async () => {
  setup({ path: "/personal/home", expenses: [expense("a", { note: "Coto" })] })

  const recent = await screen.findByRole("region", { name: "Últimos gastos" })
  expect(within(recent).getByRole("link", { name: /Coto/ })).toHaveAttribute("href", "/personal/expenses/a")
  expect(screen.getByRole("region", { name: "Resumen del mes" })).toHaveTextContent("Gastado este mes")
  expect(screen.queryByRole("region", { name: "Próximos vencimientos" })).not.toBeInTheDocument()
})

test("las pestañas llevan de Recurrentes a Día a día", async () => {
  const { user, router } = setup({ path: "/personal/expenses/recurring" })

  const tabs = await screen.findByRole("tablist", { name: "Vista de gastos" })
  await user.click(screen.getByRole("tab", { name: "Día a día" }))

  expect(await screen.findByText("Todavía no cargaste gastos este mes")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/expenses")
  // Las pestañas no se vuelven a montar: si lo hicieran, el indicador aparecería sin deslizarse
  expect(screen.getByRole("tablist", { name: "Vista de gastos" })).toBe(tabs)
})

test("Movimientos busca, filtra y limpia", async () => {
  const { user } = setup({
    path: "/personal/transactions",
    expenses: [expense("a", { note: "Coto", payment_method: visa }), expense("b", { category_id: HEALTH, note: "Farmacia" })],
  })
  expect(await screen.findByRole("link", { name: /Coto/ })).toBeInTheDocument()

  await choose(user, "Filtrar por categoría", "Salud")
  await user.keyboard("{Escape}")
  expect(screen.queryByRole("link", { name: /Coto/ })).not.toBeInTheDocument()
  expect(screen.getByText("Salió (con filtros)")).toBeInTheDocument()

  await user.type(screen.getByRole("searchbox", { name: "Buscar movimientos" }), "coto")
  await user.click(await screen.findByRole("button", { name: "Limpiar filtros" }))
  expect(await screen.findByRole("link", { name: /Coto/ })).toBeInTheDocument()
})

test("Movimientos cambia de mes, no pasa del actual y el detalle vuelve al mismo", async () => {
  const { user, router, gets } = setup({ path: "/personal/transactions", expenses: [expense("a", { note: "Coto" })] })
  expect(await screen.findByRole("button", { name: "Mes siguiente" })).toBeDisabled()

  await user.click(screen.getByRole("button", { name: "Mes anterior" }))
  await waitFor(() => expect(gets).toContain("/api/personal/expenses?month=2026-11"))
  await user.click(await screen.findByRole("link", { name: /Coto/ }))
  await user.click(await screen.findByRole("button", { name: "Cerrar" }))

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/transactions"))
  expect(router.state.location.search).toBe("?month=2026-11")
})

test("editar parte de lo guardado y respeta la cotización que tenía", async () => {
  const usd = expense("a", {
    currency: "USD", amount_cents: 2000, fx_rate: "1300.0000", fx_source: "oficial", amount_ars_cents: 2600000, note: "Libro",
  })
  const { user, calls, router } = setup({ path: "/personal/transactions/a", expenses: [usd], rates: RATES })

  await user.click(await screen.findByRole("link", { name: "Editar gasto" }))
  const note = await screen.findByLabelText("Nota (opcional)")
  expect(screen.getByLabelText("Cotización")).toHaveValue("1.300")
  await user.clear(note)
  await user.type(note, "Curso")
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() =>
    expect(calls[0]).toMatchObject({
      method: "PATCH",
      url: "/api/personal/expenses/a",
      body: { note: "Curso", fx_rate: 1300, fx_source: "oficial", amount_cents: 2000 },
    }),
  )
  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/transactions"))
})

test("un gasto puntual se marca al cargarlo", async () => {
  const first = setup({ path: "/personal/home?new=daily" })
  await first.user.type(await screen.findByLabelText("Monto"), "100")
  await choose(first.user, "Categoría", "Salud")
  await first.user.click(screen.getByRole("switch", { name: "Es un gasto puntual" }))
  await first.user.click(screen.getByRole("button", { name: "Guardar gasto" }))
  await waitFor(() => expect(first.calls[0]?.body).toMatchObject({ is_one_off: true }))
})

test("el detalle dice si es puntual y la edición lo trae marcado", async () => {
  const { user, calls } = setup({ path: "/personal/expenses/a", expenses: [expense("a", { is_one_off: true })] })

  expect(await screen.findByText("Gasto puntual")).toBeInTheDocument()
  await user.click(screen.getByRole("link", { name: "Editar gasto" }))
  const oneOff = await screen.findByRole("switch", { name: "Es un gasto puntual" })
  expect(oneOff).toBeChecked()
  await user.click(oneOff)
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() => expect(calls[0]?.body).toMatchObject({ is_one_off: false }))
})

test("el pago de un gasto recurrente no se marca puntual y avisa qué pasa al eliminarlo", async () => {
  const { user } = setup({ path: "/personal/expenses/a", expenses: [expense("a", { note: "Luz", is_recurring_payment: true })] })

  expect(await screen.findByText("Gasto recurrente")).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Eliminar" }))
  const confirm = await screen.findByRole("alertdialog", { name: "Eliminar gasto" })
  expect(within(confirm).getByText(/vuelve a quedar pendiente/)).toBeInTheDocument()
  await user.click(within(confirm).getByRole("button", { name: "Cancelar" }))

  await user.click(await screen.findByRole("link", { name: "Editar gasto" }))
  expect(await screen.findByLabelText("Nota (opcional)")).toHaveValue("Luz")
  expect(screen.queryByRole("switch", { name: "Es un gasto puntual" })).not.toBeInTheDocument()
})

test("eliminar pide confirmación", async () => {
  const { user, calls, router } = setup({ path: "/personal/expenses/a", expenses: [expense("a", { note: "Coto" })] })

  await user.click(await screen.findByRole("button", { name: "Eliminar" }))
  const confirm = await screen.findByRole("alertdialog", { name: "Eliminar gasto" })
  expect(calls).toEqual([])
  await user.click(within(confirm).getByRole("button", { name: "Eliminar" }))

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/expenses"))
  expect(calls).toMatchObject([{ method: "DELETE", url: "/api/personal/expenses/a" }])
  expect(await screen.findByText("Todavía no cargaste gastos este mes")).toBeInTheDocument()
})

test("el menú de la fila edita y elimina sin entrar al detalle", async () => {
  const { user, calls, router } = setup({ expenses: [expense("a", { note: "Coto" })] })

  expect(await screen.findByRole("link", { name: "Editar Coto" })).toHaveAttribute("href", "/personal/expenses/a/edit")
  await user.click(screen.getByRole("button", { name: "Eliminar Coto" }))
  const confirm = await screen.findByRole("alertdialog", { name: "Eliminar gasto" })
  await user.click(within(confirm).getByRole("button", { name: "Eliminar" }))

  await waitFor(() => expect(calls).toMatchObject([{ method: "DELETE", url: "/api/personal/expenses/a" }]))
  expect(router.state.location.pathname).toBe("/personal/expenses")
})

test("en celular las acciones de la fila van en un menú", async () => {
  setViewportWidth(MOBILE_WIDTH)
  const { user } = setup({ expenses: [expense("a", { note: "Coto" })] })

  await user.click(await screen.findByRole("button", { name: "Opciones de Coto" }))
  expect(await screen.findByRole("menuitem", { name: "Eliminar" })).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Editar Coto" })).not.toBeInTheDocument()
})

test("en un hogar, las filas que no se pueden cambiar no tienen menú", async () => {
  const others = expense("a", { note: "Coto", is_mine: false, can_edit: false })
  setup({ path: `${CASA}/expenses`, expenses: [others], households: MEMBER })

  expect(await screen.findByRole("link", { name: /Coto/ })).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Eliminar Coto" })).not.toBeInTheDocument()
})

test("Pasar a Hogar ofrece solo los hogares donde puede cargar y avisa que se ve el medio", async () => {
  const { user, calls } = setup({
    path: "/personal/transactions/a",
    expenses: [expense("a", { payment_method: visa })],
    households: [
      { id: "tios", name: "Tíos", role: "viewer" },
      { id: "casa", name: "Casa", role: "member" },
      { id: "quinta", name: "Quinta", role: "owner" },
    ],
  })

  await user.click(await screen.findByRole("button", { name: "Pasar a Hogar" }))
  const dialog = await screen.findByRole("dialog", { name: "Pasar a Hogar" })
  expect(within(dialog).getByText("También van a ver el medio de pago: Visa.")).toBeInTheDocument()
  await user.click(within(dialog).getByRole("combobox", { name: "Hogar" }))
  expect(screen.queryByRole("option", { name: "Tíos" })).not.toBeInTheDocument()
  await user.click(await screen.findByRole("option", { name: "Quinta" }))
  await user.click(within(dialog).getByRole("button", { name: "Pasar a Quinta" }))

  expect(await screen.findByText("Ahora está en Quinta")).toBeInTheDocument()
  expect(calls).toMatchObject([{ url: "/api/personal/expenses/a/move", body: { household_id: "quinta" } }])
})

test("en un hogar, un gasto que no se puede editar solo se mira", async () => {
  const others = expense("a", { is_mine: false, can_edit: false, paid_by: { id: "martin", name: "Martín Gil" }, payment_method: visa })
  const { router } = setup({ path: `${CASA}/transactions/a/edit`, expenses: [others], households: MEMBER })

  await waitFor(() => expect(router.state.location.pathname).toBe(`${CASA}/transactions`))
  await router.navigate(`${CASA}/transactions/a`)

  const dialog = await screen.findByRole("dialog", { name: "Detalle del gasto" })
  expect(within(dialog).getByText("Martín Gil")).toBeInTheDocument()
  expect(within(dialog).queryByRole("button", { name: "Eliminar" })).not.toBeInTheDocument()
  expect(within(dialog).queryByRole("link", { name: "Editar gasto" })).not.toBeInTheDocument()
})

test("un gasto que ya no existe vuelve a la lista", async () => {
  const { router } = setup({ path: "/personal/transactions/borrado" })

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/transactions"))
})
