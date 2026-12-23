import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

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
}

type Amount = { id: string; recorded_on: string; amount_cents: number; currency: "ARS" | "USD" }

type Method = { id: string; kind: string; name: string; provider: string; bank: string; last4: string; closing_day: number | null; due_day: number | null }

const method = (id: string, kind: string, name: string): Method => ({ id, kind, name, provider: "", bank: "", last4: "", closing_day: null, due_day: null })

const rent: Expense = {
  id: "e1",
  name: "Alquiler",
  category_id: HOUSING,
  amount_kind: "fixed",
  amount_cents: 42000000,
  currency: "ARS",
  frequency: "monthly",
  starts_on: "2026-10-31",
  next_due_on: "2026-12-31",
  pending_count: 1,
  is_auto_debit: false,
  payment_method_id: null,
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 14) })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Setup = {
  expenses?: Expense[]
  amounts?: Amount[]
  path?: string
  methods?: Method[]
  write?: (verb: string, url: string, body: unknown) => Response | undefined
  categoriesFail?: boolean
}

function setup({ expenses = [], amounts = [], path = "/personal/expenses/recurring", methods = [method(ACCOUNT, "account", "Cuenta sueldo"), method(CASH, "cash", "Efectivo")], write, categoriesFail = false }: Setup = {}) {
  let categoriesFailing = categoriesFail
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const calls: { method: string; url: string; body: unknown }[] = []
  let currentExpenses = expenses
  let currentMethods = methods
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const verb = init?.method ?? "GET"
    if (verb !== "GET") {
      const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined
      calls.push({ method: verb, url, body })
      const custom = write?.(verb, url, body)
      if (custom) return custom
      if (url === "/api/personal/payment-methods") {
        const created = method("new-method", "account", typeof body === "object" && body && "name" in body ? String(body.name) : "Nuevo")
        currentMethods = [...currentMethods, created]
        return Response.json(created, { status: 201 })
      }
      if (verb === "DELETE") {
        currentExpenses = currentExpenses.filter((item) => !url.endsWith(item.id))
        return new Response(null, { status: 204 })
      }
      return Response.json(rent, { status: verb === "POST" ? 201 : 200 })
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([]),
      "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
      "GET /api/personal/recurring-expenses/summary": () => Response.json({ pending_ars_cents: 0, pending_usd_cents: 0, paid_ars_cents: 0, paid_usd_cents: 0, missing_amount_count: 0 }),
      "GET /api/personal/recurring-expenses": () => Response.json(currentExpenses),
      "GET /api/personal/recurring-expenses/e1/amounts": () => Response.json(amounts),
      "GET /api/categories": () =>
        categoriesFailing ? new Response("{}", { status: 500 }) : Response.json([
          { id: HOUSING, slug: "vivienda", name: "Vivienda", icon: "house" },
          { id: UTILITIES, slug: "servicios", name: "Servicios", icon: "zap" },
        ]),
      "GET /api/personal/payment-methods": () => Response.json(currentMethods),
    }
    const respond = responses[`GET ${url}`]
    if (!respond) throw new Error(`Pedido sin mock: GET ${url}`)
    return respond()
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, calls, recoverCategories: () => (categoriesFailing = false) }
}

async function pickDate(user: ReturnType<typeof userEvent.setup>, day: RegExp) {
  await user.click(screen.getByRole("button", { name: "Próximo pago" }))
  await user.click(await screen.findByRole("button", { name: day }))
}

async function openEdit(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole("button", { name: `Opciones de ${name}` }))
  await user.click(await screen.findByRole("menuitem", { name: "Editar" }))
}

test("una sugerencia de monto variable abre el diálogo con el nombre, la categoría y el switch puestos", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/expenses/recurring" })

  await user.click(await screen.findByRole("link", { name: "Agregar Luz" }))

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  expect(within(dialog).getByRole("switch", { name: "El monto cambia en cada pago" })).toBeChecked()
  expect(within(dialog).getByLabelText("Nombre")).toHaveValue("Luz")
  expect(within(dialog).getByRole("combobox", { name: /^Categoría/ })).toHaveTextContent("Servicios")
})

test("agrega un gasto con monto fijo", async () => {
  const user = userEvent.setup()
  const { calls, router } = setup()

  await user.click(await within(await screen.findByRole("main")).findByRole("link", { name: "Cargar gasto" }))
  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  await user.type(within(dialog).getByLabelText("Nombre"), "Alquiler")
  await user.click(within(dialog).getByRole("combobox", { name: /^Categoría/ }))
  await user.click(await screen.findByRole("option", { name: "Vivienda" }))
  await user.type(within(dialog).getByLabelText("Monto"), "420000")
  await pickDate(user, /15 de diciembre/i)
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]).toEqual({
    method: "POST",
    url: "/api/personal/recurring-expenses",
    body: {
      name: "Alquiler",
      category_id: HOUSING,
      amount_kind: "fixed",
      amount_cents: 42000000,
      currency: "ARS",
      frequency: "monthly",
      starts_on: "2026-12-15",
      payment_method_id: null,
      is_auto_debit: false,
    },
  })
  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/expenses/recurring"))
})

test.each([
  ["18500", 1850000],
  ["", null],
])("un variable guarda el último monto, que es opcional (%s)", async (typed, cents) => {
  const user = userEvent.setup()
  const { calls, router } = setup({ path: "/personal/expenses/recurring/new?suggestion=Luz" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  if (typed) await user.type(within(dialog).getByLabelText("Último monto (opcional)"), typed)
  await pickDate(user, /20 de diciembre/i)
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toMatchObject({ amount_kind: "variable", amount_cents: cents, name: "Luz", starts_on: "2026-12-20" })
  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/expenses/recurring"))
})

test("al prender el switch del monto se conserva como último monto", async () => {
  const user = userEvent.setup()
  const { calls, router } = setup({ expenses: [rent] })

  await openEdit(user, "Alquiler")
  const dialog = await screen.findByRole("dialog", { name: "Editar gasto" })
  await user.click(within(dialog).getByRole("switch", { name: "El monto cambia en cada pago" }))
  expect(within(dialog).getByLabelText("Último monto (opcional)")).toHaveValue("420.000")
  await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/expenses/recurring"))
  expect(calls[0]?.body).toMatchObject({ amount_kind: "variable", amount_cents: 42000000 })
})

test("avisa lo que falta y no envía nada", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/expenses/recurring/new" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  expect(await within(dialog).findByText("Escribí el nombre.")).toBeInTheDocument()
  expect(within(dialog).getByText("Elegí una categoría.")).toBeInTheDocument()
  expect(within(dialog).getByText(/Escribí un importe mayor que 0/)).toBeInTheDocument()
  expect(within(dialog).getByText("Elegí la fecha del próximo pago.")).toBeInTheDocument()
  expect(calls).toHaveLength(0)
})

test("un error del servidor se muestra y deja el diálogo abierto", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/expenses/recurring/new?suggestion=Luz", write: () => new Response("{}", { status: 422 }) })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  await user.type(within(dialog).getByLabelText("Último monto (opcional)"), "1000")
  await pickDate(user, /20 de diciembre/i)
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  expect(await within(dialog).findByText(/No pudimos guardar el gasto/)).toBeInTheDocument()
})

test("el débito automático solo aparece con un medio que no es efectivo", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/expenses/recurring/new" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  expect(within(dialog).queryByRole("switch", { name: "Se debita solo" })).not.toBeInTheDocument()

  await user.click(within(dialog).getByRole("combobox", { name: /^Medio de pago/ }))
  await user.click(await screen.findByRole("option", { name: "Efectivo" }))
  expect(within(dialog).queryByRole("switch", { name: "Se debita solo" })).not.toBeInTheDocument()

  await user.click(within(dialog).getByRole("combobox", { name: /^Medio de pago/ }))
  await user.click(await screen.findByRole("option", { name: "Cuenta sueldo" }))
  expect(within(dialog).getByRole("switch", { name: "Se debita solo" })).toBeInTheDocument()
})

test("el select de medios muestra el ícono de cada uno, también el elegido con el select cerrado", async () => {
  const user = userEvent.setup()
  const galicia = { ...method(ACCOUNT, "account", "Cuenta sueldo"), bank: "galicia" }
  setup({ path: "/personal/expenses/recurring/new?suggestion=Alquiler", methods: [galicia, method(CASH, "cash", "Efectivo")] })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  const select = within(dialog).getByRole("combobox", { name: /^Medio de pago/ })
  expect(select.querySelector("svg")).not.toBeNull()

  await user.click(select)
  const option = await screen.findByRole("option", { name: "Cuenta sueldo" })
  expect(option.querySelector("img")).toHaveAttribute("src", "/provider-logos/bank_galicia.png")
  expect(screen.getByRole("option", { name: "Efectivo" }).querySelector("svg")).not.toBeNull()
  expect(screen.getByRole("option", { name: "Agregar medio" }).querySelector("svg")).not.toBeNull()

  await user.click(option)
  expect(within(dialog).getByRole("combobox", { name: /^Medio de pago/ }).querySelector("img")).toHaveAttribute("src", "/provider-logos/bank_galicia.png")
})

test("el calendario del próximo pago no deja elegir días pasados ni más de un año adelante", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/expenses/recurring/new?suggestion=Alquiler" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  await user.click(within(dialog).getByRole("button", { name: "Próximo pago" }))

  expect(await screen.findByRole("button", { name: /13 de diciembre/i })).toBeDisabled()
  expect(screen.getByRole("button", { name: /14 de diciembre/i })).toBeEnabled()
  expect(screen.getByRole("button", { name: /15 de diciembre/i })).toBeEnabled()
  expect(screen.queryByRole("button", { name: /15 de diciembre de 2027/i })).not.toBeInTheDocument()
})

test("agrega un medio desde el gasto sin perder lo escrito y lo deja elegido", async () => {
  const user = userEvent.setup()
  const { calls, router } = setup({ path: "/personal/expenses/recurring/new?suggestion=Alquiler", methods: [] })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  await user.type(within(dialog).getByLabelText("Monto"), "5000")
  await user.click(within(dialog).getByRole("combobox", { name: /^Medio de pago/ }))
  await user.click(await screen.findByRole("option", { name: "Agregar medio" }))

  const methodDialog = await screen.findByRole("dialog", { name: "Agregar medio de pago" })
  await user.type(within(methodDialog).getByLabelText("Nombre"), "Cuenta nueva")
  await user.click(within(methodDialog).getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Agregar medio de pago" })).not.toBeInTheDocument())
  expect(calls[0]).toMatchObject({ method: "POST", url: "/api/personal/payment-methods" })
  const expenseDialog = screen.getByRole("dialog", { name: "Agregar gasto recurrente" })
  expect(within(expenseDialog).getByLabelText("Nombre")).toHaveValue("Alquiler")
  expect(within(expenseDialog).getByLabelText("Monto")).toHaveValue("5.000")
  expect(within(expenseDialog).getByRole("combobox", { name: /^Medio de pago/ })).toHaveTextContent("Cuenta nueva")
  expect(router.state.location.pathname).toBe("/personal/expenses/recurring/new")
})

test("edita un gasto y conserva la fecha original si no la cambia", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ expenses: [rent] })

  await openEdit(user, "Alquiler")
  const dialog = await screen.findByRole("dialog", { name: "Editar gasto" })
  expect(within(dialog).getByLabelText("Nombre")).toHaveValue("Alquiler")
  expect(within(dialog).getByLabelText("Monto")).toHaveValue("420.000")
  expect(within(dialog).getByRole("button", { name: "Próximo pago" })).toHaveTextContent("31 de diciembre de 2026")

  await user.clear(within(dialog).getByLabelText("Nombre"))
  await user.type(within(dialog).getByLabelText("Nombre"), "Alquiler depto")
  await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]).toMatchObject({
    method: "PATCH",
    url: "/api/personal/recurring-expenses/e1",
    body: { name: "Alquiler depto", starts_on: "2026-10-31", amount_cents: 42000000 },
  })
})

test("la edición muestra el historial de montos y cuánto cambió cada vez", async () => {
  setup({
    path: "/personal/expenses/recurring/e1",
    expenses: [rent],
    amounts: [
      { id: "a2", recorded_on: "2026-12-10", amount_cents: 42000000, currency: "ARS" },
      { id: "a1", recorded_on: "2026-08-10", amount_cents: 37500000, currency: "ARS" },
    ],
  })

  const history = await screen.findByRole("region", { name: "Historial de montos" })
  const [latest, first] = within(history).getAllByRole("listitem")
  expect(latest).toHaveTextContent(/10 dic\+12\s?%\$ 420\.000/)
  expect(first).toHaveTextContent(/10 ago\$ 375\.000/)
})

test("un historial largo muestra los últimos y ofrece ver todos", async () => {
  const user = userEvent.setup()
  setup({
    path: "/personal/expenses/recurring/e1",
    expenses: [rent],
    amounts: Array.from({ length: 8 }, (_, index) => ({ id: `a${index}`, recorded_on: `2026-0${8 - index}-10`, amount_cents: 1000, currency: "ARS" as const })),
  })

  const history = await screen.findByRole("region", { name: "Historial de montos" })
  expect(within(history).getAllByRole("listitem")).toHaveLength(6)
  await user.click(within(history).getByRole("button", { name: "Ver todos" }))
  expect(within(history).getAllByRole("listitem")).toHaveLength(8)
})

test("elimina un gasto desde el menú de la card, después de confirmar", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ expenses: [rent] })

  await user.click(await screen.findByRole("button", { name: "Opciones de Alquiler" }))
  await user.click(await screen.findByRole("menuitem", { name: "Eliminar" }))
  const confirm = await screen.findByRole("alertdialog", { name: "Eliminar gasto" })
  expect(calls).toHaveLength(0)
  await user.click(within(confirm).getByRole("button", { name: "Eliminar" }))

  await waitFor(() => expect(calls).toEqual([{ method: "DELETE", url: "/api/personal/recurring-expenses/e1", body: undefined }]))
  expect(await screen.findByText("Todavía no cargaste gastos recurrentes")).toBeInTheDocument()
})

test("un gasto que no existe vuelve a la lista", async () => {
  const { router } = setup({ path: "/personal/expenses/recurring/nada", expenses: [rent] })

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/expenses/recurring"))
})

test("un importe negativo no se corrige en silencio: se rechaza", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/expenses/recurring/new?suggestion=Luz" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  await user.type(within(dialog).getByLabelText("Último monto (opcional)"), "-1.234,56")
  await pickDate(user, /20 de diciembre/i)
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  expect(await within(dialog).findByText(/Escribí un importe mayor que 0/)).toBeInTheDocument()
  expect(calls).toHaveLength(0)
})

test("al cambiar la frecuencia se envía el próximo pago que se vio", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ expenses: [rent] })

  await openEdit(user, "Alquiler")
  const dialog = await screen.findByRole("dialog", { name: "Editar gasto" })
  await user.click(within(dialog).getByRole("combobox", { name: /^Frecuencia/ }))
  await user.click(await screen.findByRole("option", { name: "Semanal" }))
  await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toMatchObject({ frequency: "weekly", starts_on: "2026-12-31" })
})

test("si falla la carga de las categorías el diálogo ofrece reintentar", async () => {
  const user = userEvent.setup()
  const { recoverCategories } = setup({ path: "/personal/expenses/recurring/new", categoriesFail: true })

  const dialog = await screen.findByRole("dialog", { name: "Agregar gasto recurrente" })
  expect(await within(dialog).findByRole("alert")).toHaveTextContent("No pudimos cargar los datos del gasto.")
  recoverCategories()
  await user.click(within(dialog).getByRole("button", { name: "Reintentar" }))
  // El formulario es otro diálogo: el del error se reemplaza
  expect(await screen.findByLabelText("Nombre")).toBeInTheDocument()
})
