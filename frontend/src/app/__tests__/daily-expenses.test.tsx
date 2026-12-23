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
type Recurring = components["schemas"]["RecurringExpenseOut"]
type Member = components["schemas"]["MemberOut"]

const SUPER = "c1000000-0000-4000-8000-000000000001"
const HEALTH = "c1000000-0000-4000-8000-000000000002"
const VISA = "a1000000-0000-4000-8000-000000000001"
const CASH = "a1000000-0000-4000-8000-000000000002"
const CASA = "/households/casa"
const DAILY = "/personal/expenses/daily"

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
  image_url: null,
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

const RECURRING: Recurring = {
  id: "luz",
  name: "Luz",
  category_id: SUPER,
  amount_kind: "fixed",
  amount_cents: 1000,
  currency: "ARS",
  frequency: "monthly",
  starts_on: "2026-01-01",
  next_due_on: "2026-12-20",
  pending_count: 1,
  is_auto_debit: false,
  payment_method_id: null,
  paid_on: null,
  image_url: null,
}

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
  recurring?: Recurring[]
  households?: { id: string; name: string; role: string }[]
  rates?: unknown[]
  totals?: components["schemas"]["RecurringSummaryOut"]
  respond?: (verb: string) => Response | undefined
}

function setup({ path = "/personal/expenses", expenses = [], previous = [], recurring = [], households = [], rates = [], totals, respond }: Setup = {}) {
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
    "/api/personal/recurring-expenses/summary": () => totals ?? ({ pending_ars_cents: 0, pending_usd_cents: 0, paid_ars_cents: 0, paid_usd_cents: 0, missing_amount_count: 0 }),
    "/api/personal/recurring-expenses": () => recurring,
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
    if (url.includes("/expenses?month=2026-11")) {
      return Response.json({
        expenses: previous,
        total_ars_cents: previous.reduce((total, item) => total + item.month_ars_cents, 0),
        today_ars_cents: null,
        daily_ars_cents: 0,
        recurring_ars_cents: 0,
        today_daily_ars_cents: null,
      })
    }
    if (url.includes("/expenses?month=")) {
      const sum = (items: Expense[]) => items.reduce((total, item) => total + item.month_ars_cents, 0)
      const personal = url.startsWith("/api/personal")
      return Response.json({
        expenses: current,
        total_ars_cents: sum(current),
        today_ars_cents: 0,
        daily_ars_cents: personal ? sum(current.filter((item) => !item.is_recurring_payment)) : null,
        recurring_ars_cents: personal ? sum(current.filter((item) => item.is_recurring_payment)) : null,
        today_daily_ars_cents: personal ? 0 : null,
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

async function openMenu(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole("button", { name: `Opciones de ${name}` }))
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

test("Día a día tiene su botón, que abre el alta sin preguntar el tipo", async () => {
  const { user } = setup({ path: DAILY })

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
    path: DAILY,
    expenses: [
      expense("a", { note: "Coto" }),
      expense("b", { spent_on: "2026-09-15", installment: 4, installments: 12, month_cents: 100, month_ars_cents: 100, payment_method: visa }),
    ],
  })

  const today = await screen.findByRole("region", { name: "Hoy" })
  expect(within(today).getByText("Coto")).toBeInTheDocument()
  const installments = screen.getByRole("region", { name: "Cuotas de compras anteriores" })
  expect(within(installments).getByRole("listitem")).toHaveTextContent(/Visa.*Cuota 4 de 12/)
  expect(screen.getByRole("region", { name: "Resumen del mes" })).toHaveTextContent("$ 12.501")
  expect(screen.getByRole("link", { name: "Ver noviembre" })).toHaveAttribute("href", "/personal/expenses?month=2026-11")
})

test("Día a día filtra por categoría y busca, y avisa si nada coincide", async () => {
  const { user } = setup({
    expenses: [expense("a", { note: "Coto" }), expense("f", { note: "Farmacia", category_id: HEALTH })],
  })
  expect(await screen.findByText("Coto")).toBeInTheDocument()

  await choose(user, "Filtrar por categoría", "Salud")
  await user.keyboard("{Escape}")
  expect(screen.getByText("Farmacia")).toBeInTheDocument()
  expect(screen.queryByText("Coto")).not.toBeInTheDocument()

  await user.type(screen.getByRole("searchbox", { name: "Buscar gastos" }), "zzz")
  expect(await screen.findByText("No hay gastos que coincidan")).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Limpiar filtros" }))
  expect(await screen.findByText("Coto")).toBeInTheDocument()
})

test("sugiere repetir lo que más se carga y abre el alta sin monto", async () => {
  const { user, router } = setup({
    path: DAILY,
    expenses: [expense("a", { note: "Coto", spent_on: "2026-12-05" }), expense("b", { note: "Coto", spent_on: "2026-12-06" })],
    previous: [expense("c", { note: "Kiosco", spent_on: "2026-11-05" })],
  })

  const repeat = await screen.findByRole("link", { name: "Repetir Coto" })
  expect(screen.queryByRole("link", { name: "Repetir Kiosco" })).not.toBeInTheDocument()
  await user.click(repeat)

  expect(await screen.findByLabelText("Nota (opcional)")).toHaveValue("Coto")
  expect(screen.getByLabelText("Monto")).toHaveValue("")
  expect(router.state.location.search).toContain("repeat=b")
})

test("Duplicar abre el alta con el monto y la nota del gasto", async () => {
  const { user } = setup({ expenses: [expense("a", { note: "Coto", amount_cents: 1250000 })] })

  await openMenu(user, "Coto")
  await user.click(await screen.findByRole("menuitem", { name: "Duplicar" }))

  expect(await screen.findByLabelText("Nota (opcional)")).toHaveValue("Coto")
  expect(screen.getByLabelText("Monto")).toHaveValue("12.500")
})

test("Inicio resume lo gastado y los últimos gastos", async () => {
  setup({ path: "/personal/home", expenses: [expense("a", { note: "Coto" })] })

  const recent = await screen.findByRole("region", { name: "Últimos gastos" })
  expect(within(recent).getByText("Coto")).toBeInTheDocument()
  expect(screen.getByRole("region", { name: "Resumen del mes" })).toHaveTextContent("Gastado este mes")
  expect(screen.queryByRole("region", { name: "Próximos vencimientos" })).not.toBeInTheDocument()
})

test("las pestañas llevan de Recurrentes a Día a día", async () => {
  const { user, router } = setup({ path: "/personal/expenses/recurring" })

  const tabs = await screen.findByRole("tablist", { name: "Vista de gastos" })
  await user.click(screen.getByRole("tab", { name: "Día a día" }))

  expect(await screen.findByText("Todavía no cargaste gastos este mes")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(DAILY)
  // Las pestañas no se vuelven a montar: si lo hicieran, el indicador aparecería sin deslizarse
  expect(screen.getByRole("tablist", { name: "Vista de gastos" })).toBe(tabs)
})

test.each([
  ["/personal/transactions?month=2026-11", "/personal/expenses", "?month=2026-11"],
  ["/personal/transactions/a/edit?month=2026-11", "/personal/expenses/a/edit", "?month=2026-11"],
  [`${CASA}/transactions`, `${CASA}/expenses`, ""],
])("el enlace viejo %s lleva a Gastos", async (path, pathname, search) => {
  const list = [expense("a", { note: "Coto" })]
  const { router } = setup({ path, expenses: list, previous: list, households: MEMBER })

  await waitFor(() => expect(router.state.location.pathname).toBe(pathname))
  expect(router.state.location.search).toBe(search)
})

test("editar parte de lo guardado y respeta la cotización que tenía", async () => {
  const usd = expense("a", {
    currency: "USD", amount_cents: 2000, fx_rate: "1300.0000", fx_source: "oficial", amount_ars_cents: 2600000, note: "Libro",
  })
  const { user, calls, router } = setup({ path: "/personal/expenses/a/edit", expenses: [usd], rates: RATES })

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
  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/expenses"))
})

test("un gasto puntual se marca al cargarlo", async () => {
  const first = setup({ path: "/personal/home?new=daily" })
  await first.user.type(await screen.findByLabelText("Monto"), "100")
  await choose(first.user, "Categoría", "Salud")
  await first.user.click(screen.getByRole("switch", { name: "Es un gasto puntual" }))
  await first.user.click(screen.getByRole("button", { name: "Guardar gasto" }))
  await waitFor(() => expect(first.calls[0]?.body).toMatchObject({ is_one_off: true }))
})

test("la lista marca los puntuales y la edición lo trae marcado", async () => {
  const { user, calls } = setup({ expenses: [expense("a", { is_one_off: true })] })

  expect(await screen.findByText("Puntual")).toBeInTheDocument()
  await openMenu(user, "Supermercado")
  await user.click(await screen.findByRole("menuitem", { name: "Editar" }))
  const oneOff = await screen.findByRole("switch", { name: "Es un gasto puntual" })
  expect(oneOff).toBeChecked()
  await user.click(oneOff)
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() => expect(calls[0]?.body).toMatchObject({ is_one_off: false }))
})

test("el pago de un gasto recurrente no se marca puntual y avisa qué pasa al eliminarlo", async () => {
  const { user } = setup({ expenses: [expense("a", { note: "Luz", is_recurring_payment: true })] })

  expect(await screen.findByText("Recurrente")).toBeInTheDocument()
  await openMenu(user, "Luz")
  await user.click(await screen.findByRole("menuitem", { name: "Eliminar" }))
  const confirm = await screen.findByRole("alertdialog", { name: "Eliminar gasto" })
  expect(within(confirm).getByText(/vuelve a quedar pendiente/)).toBeInTheDocument()
  await user.click(within(confirm).getByRole("button", { name: "Cancelar" }))

  await openMenu(user, "Luz")
  await user.click(await screen.findByRole("menuitem", { name: "Editar" }))
  expect(await screen.findByLabelText("Nota (opcional)")).toHaveValue("Luz")
  expect(screen.queryByRole("switch", { name: "Es un gasto puntual" })).not.toBeInTheDocument()
})

test("la lista muestra la cotización, las cuotas y el medio", async () => {
  const usd = expense("a", {
    currency: "USD", amount_cents: 6000, amount_ars_cents: 7800000, fx_rate: "1300.0000", fx_source: "oficial",
    note: "Curso", payment_method: visa, installments: 3, installment: 2, month_cents: 2000, month_ars_cents: 2600000,
    spent_on: "2026-11-05",
  })
  setup({ expenses: [usd] })

  const row = (await screen.findByText("Curso")).closest("li")
  expect(row).toHaveTextContent("Cuota 2 de 3")
  expect(row).toHaveTextContent("Total US$ 60")
  expect(row).toHaveTextContent("Compra del")
  expect(row).toHaveTextContent("a $ 1.300")
  expect(row).toHaveTextContent("Visa")
})

test("eliminar pide confirmación", async () => {
  const { user, calls } = setup({ expenses: [expense("a", { note: "Coto" })] })

  await openMenu(user, "Coto")
  await user.click(await screen.findByRole("menuitem", { name: "Eliminar" }))
  const confirm = await screen.findByRole("alertdialog", { name: "Eliminar gasto" })
  expect(calls).toEqual([])
  await user.click(within(confirm).getByRole("button", { name: "Eliminar" }))

  await waitFor(() => expect(calls).toMatchObject([{ method: "DELETE", url: "/api/personal/expenses/a" }]))
  expect(await screen.findByText("Todavía no cargaste gastos este mes")).toBeInTheDocument()
})

test("la fila no tiene botones sueltos: todas las acciones van en el menú", async () => {
  const { user } = setup({ expenses: [expense("a", { note: "Coto" })] })

  expect(await screen.findByText("Coto")).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Editar Coto" })).not.toBeInTheDocument()
  await openMenu(user, "Coto")
  expect(await screen.findByRole("menuitem", { name: "Editar" })).toHaveAttribute("href", "/personal/expenses/a/edit")
  expect(screen.getByRole("menuitem", { name: "Duplicar" })).toBeInTheDocument()
  expect(screen.getByRole("menuitem", { name: "Eliminar" })).toBeInTheDocument()
})

test("avisa lo que vence hoy o ya venció y lleva a pagarlo", async () => {
  const { user, router } = setup({
    path: DAILY,
    expenses: [expense("a", { note: "Coto" })],
    recurring: [
      { ...RECURRING, id: "luz", name: "Luz", next_due_on: "2026-12-07" },
      { ...RECURRING, id: "gas", name: "Gas", next_due_on: "2026-12-03" },
      { ...RECURRING, id: "agua", name: "Agua", next_due_on: "2026-12-20" },
    ],
  })

  expect(await screen.findByText("Luz vence hoy")).toBeInTheDocument()
  expect(screen.getByText("Gas venció el 3 dic")).toBeInTheDocument()
  expect(screen.queryByText(/Agua/)).not.toBeInTheDocument()
  await user.click(screen.getByRole("link", { name: "Ya lo pagué: Luz" }))
  expect(router.state.location.pathname).toBe("/personal/expenses/recurring/luz/pay")
})

test("en un hogar, las filas que no se pueden cambiar no tienen menú", async () => {
  const others = expense("a", { note: "Coto", is_mine: false, can_edit: false })
  setup({ path: `${CASA}/expenses`, expenses: [others], households: MEMBER })

  expect(await screen.findByText("Coto")).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Eliminar Coto" })).not.toBeInTheDocument()
})

test("Pasar a Hogar ofrece solo los hogares donde puede cargar y avisa que se ve el medio", async () => {
  const { user, calls } = setup({
    expenses: [expense("a", { payment_method: visa })],
    households: [
      { id: "tios", name: "Tíos", role: "viewer" },
      { id: "casa", name: "Casa", role: "member" },
      { id: "quinta", name: "Quinta", role: "owner" },
    ],
  })

  await openMenu(user, "Supermercado")
  await user.click(await screen.findByRole("menuitem", { name: "Pasar a Hogar" }))
  const dialog = await screen.findByRole("dialog", { name: "Pasar a Hogar" })
  expect(within(dialog).getByText("También van a ver el medio de pago: Visa.")).toBeInTheDocument()
  await user.click(within(dialog).getByRole("combobox", { name: "Hogar" }))
  expect(screen.queryByRole("option", { name: "Tíos" })).not.toBeInTheDocument()
  await user.click(await screen.findByRole("option", { name: "Quinta" }))
  await user.click(within(dialog).getByRole("button", { name: "Pasar a Quinta" }))

  expect(await screen.findByText("Ahora está en Quinta")).toBeInTheDocument()
  expect(calls).toMatchObject([{ url: "/api/personal/expenses/a/move", body: { household_id: "quinta" } }])
})

test("en un hogar, un gasto que no se puede editar solo se mira en la lista", async () => {
  const others = expense("a", { is_mine: false, can_edit: false, paid_by: { id: "martin", name: "Martín Gil" }, payment_method: visa })
  const { router } = setup({ path: `${CASA}/expenses/a/edit`, expenses: [others], households: MEMBER })

  await waitFor(() => expect(router.state.location.pathname).toBe(`${CASA}/expenses`))
  expect(await screen.findByText("Pagó Martín Gil")).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: /^Eliminar/ })).not.toBeInTheDocument()
  expect(screen.queryByRole("link", { name: /^Editar/ })).not.toBeInTheDocument()
})

test("un gasto que ya no existe vuelve a la lista", async () => {
  const { router } = setup({ path: "/personal/expenses/borrado/edit" })

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/expenses"))
})

const BOTH_KINDS = [
  expense("a", { note: "Coto" }),
  expense("b", { note: "Luz", is_recurring_payment: true, category_id: HEALTH, amount_cents: 100000, amount_ars_cents: 100000 }),
]

test("Todos suma los dos tipos, dice cuánto es de cada uno y filtra por tipo", async () => {
  const { user } = setup({ expenses: BOTH_KINDS })

  const summary = await screen.findByRole("region", { name: "Resumen del mes" })
  expect(summary).toHaveTextContent("Gastado$ 13.500")
  expect(summary).toHaveTextContent("Día a día$ 12.500Recurrentes$ 1.000Por pagarAl día")

  await choose(user, "Filtrar por tipo", "Recurrentes")
  await user.keyboard("{Escape}")
  expect(screen.getByText("Luz")).toBeInTheDocument()
  expect(screen.queryByText("Coto")).not.toBeInTheDocument()
  expect(screen.getByRole("status")).toHaveTextContent("1 gasto · $ 1.000")
  expect(summary).toHaveTextContent("$ 13.500")
})

test("Día a día deja afuera los pagos de recurrentes, de la lista y del total", async () => {
  setup({ path: DAILY, expenses: BOTH_KINDS })

  expect(await screen.findByText("Coto")).toBeInTheDocument()
  expect(screen.queryByText("Luz")).not.toBeInTheDocument()
  expect(screen.getByRole("region", { name: "Resumen del mes" })).toHaveTextContent("Gastado del día a día$ 12.500")
  expect(screen.queryByRole("region", { name: "En qué se fue" })).not.toBeInTheDocument()
  expect(screen.queryByRole("combobox", { name: "Filtrar por tipo" })).not.toBeInTheDocument()
})

test("Todos cambia de mes, no pasa del actual y el mes viaja entre pestañas", async () => {
  const { user, router, gets } = setup({ previous: [expense("c", { note: "Kiosco", spent_on: "2026-11-05" })] })
  expect(await screen.findByRole("button", { name: "Mes siguiente" })).toBeDisabled()

  await user.click(screen.getByRole("button", { name: "Mes anterior" }))
  await waitFor(() => expect(gets).toContain("/api/personal/expenses?month=2026-10"))
  expect(await screen.findByText("Kiosco")).toBeInTheDocument()
  expect(screen.getByRole("region", { name: "Resumen del mes" })).toHaveTextContent("Día a día$ 0Recurrentes$ 0")
  expect(screen.getByRole("region", { name: "Resumen del mes" })).not.toHaveTextContent("Por pagar")

  await user.click(screen.getByRole("tab", { name: "Día a día" }))
  expect(router.state.location.search).toBe("?month=2026-11")
  await user.click(screen.getByRole("tab", { name: "Todos" }))
  expect(await screen.findByText("Kiosco")).toBeInTheDocument()
})

test.each([
  ["Todos", "/personal/expenses", ""],
  ["Todos en un mes anterior", "/personal/expenses", "?month=2026-11"],
  ["Día a día", DAILY, ""],
])("editar desde %s vuelve a la misma pestaña y mes", async (_, path, search) => {
  const list = [expense("a", { note: "Coto" })]
  const { user, router } = setup({ path: path + search, expenses: list, previous: list })

  await openMenu(user, "Coto")
  await user.click(await screen.findByRole("menuitem", { name: "Editar" }))
  await user.click(await screen.findByRole("button", { name: "Cerrar" }))

  await waitFor(() => expect(router.state.location.pathname).toBe(path))
  expect(router.state.location.search).toBe(search)
})

test.each([
  ["/personal/expenses", "¿Qué gasto querés cargar?"],
  [DAILY, "Cargar gasto del día a día"],
])("Cargar gasto en %s abre su diálogo", async (path, title) => {
  const { user } = setup({ path, expenses: [expense("a", { note: "Coto" })] })
  await screen.findByText("Coto")

  await user.click(within(screen.getByRole("main")).getByRole("link", { name: "Cargar gasto" }))

  expect(await screen.findByRole("dialog", { name: title })).toBeInTheDocument()
})

test("tocar una categoría de En qué se fue filtra la lista y tocarla de nuevo la suelta", async () => {
  const { user } = setup({
    expenses: [expense("a", { note: "Coto" }), expense("f", { note: "Farmacia", category_id: HEALTH, amount_cents: 100000, amount_ars_cents: 100000 })],
  })

  const breakdown = await screen.findByRole("region", { name: "En qué se fue" })
  const health = within(breakdown).getByRole("button", { name: /^Salud/ })
  await user.click(health)

  expect(health).toHaveAttribute("aria-pressed", "true")
  expect(screen.queryByText("Coto")).not.toBeInTheDocument()
  expect(screen.getByRole("combobox", { name: "Filtrar por categoría" })).toHaveTextContent("Salud")
  expect(within(breakdown).getByRole("button", { name: /^Supermercado/ })).toHaveTextContent("93 %")

  await user.click(health)
  expect(health).toHaveAttribute("aria-pressed", "false")
  expect(screen.getByText("Coto")).toBeInTheDocument()

  await choose(user, "Filtrar por categoría", "Salud")
  await user.keyboard("{Escape}")
  expect(health).toHaveAttribute("aria-pressed", "true")
})

test("Resto despliega las demás categorías y limpiar los filtros las suelta", async () => {
  const ids = [SUPER, HEALTH, "c3", "c4", "c5"]
  const { user } = setup({
    expenses: ids.map((category_id, index) =>
      expense(`g${index}`, { note: `Gasto ${index}`, category_id, amount_cents: 1000 - index, amount_ars_cents: 1000 - index }),
    ),
  })

  const breakdown = await screen.findByRole("region", { name: "En qué se fue" })
  const others = within(breakdown).getByRole("button", { name: /^Resto/ })
  expect(others).toHaveAttribute("aria-expanded", "false")
  expect(within(breakdown).getAllByRole("button")).toHaveLength(5)

  await user.click(others)
  expect(others).toHaveAttribute("aria-expanded", "true")
  const extra = within(breakdown).getAllByRole("button")[5]
  if (!extra) throw new Error("Falta la categoría desplegada")
  await user.click(extra)
  expect(screen.getByText("Gasto 4")).toBeInTheDocument()
  expect(screen.queryByText("Gasto 0")).not.toBeInTheDocument()

  // Plegada, la que filtra sigue a la vista
  await user.click(others)
  expect(within(breakdown).getAllByRole("button", { pressed: true })).toHaveLength(1)

  await user.type(screen.getByRole("searchbox", { name: "Buscar gastos" }), "zzz")
  await user.click(await screen.findByRole("button", { name: "Limpiar filtros" }))
  expect(within(breakdown).queryByRole("button", { pressed: true })).not.toBeInTheDocument()
  expect(screen.getByText("Gasto 0")).toBeInTheDocument()
})

test("en celular los filtros van en una hoja y el botón dice cuántos hay", async () => {
  setViewportWidth(MOBILE_WIDTH)
  const { user } = setup({ expenses: BOTH_KINDS })

  await user.click(await screen.findByRole("button", { name: "Filtros" }))
  await screen.findByRole("dialog", { name: "Filtros" })
  await choose(user, "Filtrar por tipo", "Recurrentes")
  await user.keyboard("{Escape}")
  await user.click(screen.getByRole("button", { name: "Listo" }))

  expect(await screen.findByRole("button", { name: "Filtros (1)" })).toBeInTheDocument()
  expect(screen.queryByText("Coto")).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Limpiar filtros" }))
  expect(await screen.findByText("Coto")).toBeInTheDocument()
})

test("en otro mes se puede volver al actual", async () => {
  const { user, router } = setup({ path: "/personal/expenses?month=2026-11", expenses: BOTH_KINDS })

  await user.click(await screen.findByRole("button", { name: "Volver a este mes" }))

  await waitFor(() => expect(router.state.location.search).toBe("?month=2026-12"))
  await waitFor(() => expect(screen.queryByRole("button", { name: "Volver a este mes" })).not.toBeInTheDocument())
})

test("Por pagar se despliega con lo que falta y lleva a ese gasto en Recurrentes", async () => {
  const pending: Recurring[] = [
    { ...RECURRING, id: "gas", name: "Gas", amount_kind: "variable", amount_cents: null, next_due_on: "2026-12-24" },
    { ...RECURRING, id: "limpieza", name: "Limpieza", frequency: "weekly", next_due_on: "2026-12-10", pending_count: 3 },
    { ...RECURRING, id: "luz", name: "Luz", next_due_on: "2026-12-05" },
    { ...RECURRING, id: "alquiler", name: "Alquiler", next_due_on: "2027-01-05", pending_count: 0 },
  ]
  const { user, router } = setup({
    expenses: [expense("a")],
    recurring: pending,
    totals: { pending_ars_cents: 4000, pending_usd_cents: 0, paid_ars_cents: 0, paid_usd_cents: 0, missing_amount_count: 1 },
  })

  const button = await screen.findByRole("button", { name: "Por pagar: $ 40" })
  expect(button).toHaveAttribute("aria-expanded", "false")
  expect(screen.queryByRole("link", { name: /Luz/ })).not.toBeInTheDocument()
  await user.click(button)

  const summary = screen.getByRole("region", { name: "Resumen del mes" })
  const links = within(summary).getAllByRole("link")
  expect(links.map((link) => link.textContent?.replace(/\s/g, " "))).toEqual([
    "LuzVenció el 5 dic$ 10",
    "LimpiezaVence el 10 dic · 3 pagos$ 30",
    "GasVence el 24 dicMonto variable",
  ])

  await user.click(within(summary).getByRole("link", { name: /^Limpieza/ }))

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/expenses/recurring"))
  const options = await screen.findByRole("button", { name: "Opciones de Limpieza" })
  expect(options.closest("li")).toHaveClass("row-highlight")
  expect(screen.getByRole("button", { name: "Opciones de Luz" }).closest("li")).not.toHaveClass("row-highlight")
})

test("Día a día muestra lo de hoy y lo puntual al lado del total", async () => {
  setup({ path: DAILY, expenses: [expense("a", { is_one_off: true }), expense("b")] })

  const summary = await screen.findByRole("region", { name: "Resumen del mes" })
  expect(summary).toHaveTextContent("Gastado del día a día$ 25.000HoySin gastosPuntuales$ 12.500")
})
