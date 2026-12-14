import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

const ACCOUNT = "a1000000-0000-4000-8000-000000000001"
const CARD = "a1000000-0000-4000-8000-000000000003"
const HOUSEHOLD_ID = "b1000000-0000-4000-8000-000000000001"

type Income = {
  id: string
  kind: "salary" | "pension" | "rent" | "benefit" | "other"
  name: string
  amount_kind: "fixed" | "varies"
  amount_cents: number | null
  currency: "ARS" | "USD"
  frequency: string
  starts_on: string | null
  next_due_on: string | null
  deposit_to_id: string | null
  has_bonus: boolean
}

type Method = { id: string; kind: string; name: string; provider: string; bank: string; last4: string; closing_day: number | null; due_day: number | null }

const method = (id: string, kind: string, name: string): Method => ({ id, kind, name, provider: "", bank: "", last4: "", closing_day: null, due_day: null })

type Tax = {
  status: "none" | "monotributo" | "registered"
  category: string
  fee_cents: number | null
  fee_due_day: number | null
  fee_in_expenses: boolean
  no_income: boolean
}

const NO_TAX: Tax = { status: "none", category: "", fee_cents: null, fee_due_day: null, fee_in_expenses: false, no_income: false }

const income = (id: string, overrides: Partial<Income> = {}): Income => ({
  id,
  kind: "salary",
  name: "",
  amount_kind: "fixed",
  amount_cents: 120000000,
  currency: "ARS",
  frequency: "monthly",
  starts_on: "2026-10-31",
  next_due_on: "2026-12-31",
  deposit_to_id: null,
  has_bonus: false,
  ...overrides,
})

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
  incomes?: Income[]
  path?: string
  listFails?: boolean
  tax?: Tax
  taxFails?: boolean
  write?: (verb: string, url: string, body: unknown) => Response | undefined
}

function setup({ incomes = [], path = "/personal/income", listFails = false, tax = NO_TAX, taxFails = false, write }: Setup = {}) {
  let failing = listFails
  let taxFailing = taxFails
  let current = incomes
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const calls: { method: string; url: string; body: unknown }[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const verb = init?.method ?? "GET"
    if (verb !== "GET") {
      const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined
      calls.push({ method: verb, url, body })
      const custom = write?.(verb, url, body)
      if (custom) return custom
      if (verb === "PUT") return Response.json(tax)
      if (verb === "DELETE") {
        current = current.filter((item) => !url.endsWith(item.id))
        return new Response(null, { status: 204 })
      }
      return Response.json(income("new"), { status: verb === "POST" ? 201 : 200 })
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([]),
      "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
      "GET /api/personal/income-sources": () => (failing ? new Response("{}", { status: 500 }) : Response.json(current)),
      "GET /api/personal/tax-profile": () => (taxFailing ? new Response("{}", { status: 500 }) : Response.json(tax)),
      "GET /api/personal/payment-methods": () =>
        Response.json([method(ACCOUNT, "account", "Cuenta sueldo"), method(CARD, "credit_card", "Visa")]),
      [`GET /api/households/${HOUSEHOLD_ID}`]: () => Response.json({ kind: "household", name: "Casa", role: "owner" }),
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
  return { router, calls, recover: () => (failing = false), recoverTax: () => (taxFailing = false) }
}

async function pickDate(user: ReturnType<typeof userEvent.setup>, day: RegExp) {
  await user.click(screen.getByRole("button", { name: "Próximo cobro" }))
  await user.click(await screen.findByRole("button", { name: day }))
}

test("sin ingresos muestra los tipos con su descripción", async () => {
  setup()

  expect(await screen.findByRole("link", { name: /Sueldo/ })).toHaveAttribute("href", "/personal/income/new?kind=salary")
  expect(screen.getByRole("link", { name: /Jubilación/ })).toHaveAttribute("href", "/personal/income/new?kind=pension")
  expect(screen.getByText("AUH, asignaciones familiares y otros beneficios.")).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Agregar ingreso" })).not.toBeInTheDocument()
})

test("muestra cada ingreso con su monto, frecuencia, cuenta y aguinaldo", async () => {
  setup({
    incomes: [
      income("1", { name: "Empresa", deposit_to_id: ACCOUNT, has_bonus: true }),
      income("2", { kind: "other", amount_kind: "varies", amount_cents: 50000000, frequency: "irregular", starts_on: null, next_due_on: null }),
      income("3", { kind: "rent", amount_kind: "varies", amount_cents: null, currency: "USD" }),
    ],
  })

  const salary = await screen.findByRole("link", { name: "Editar Sueldo · Empresa" })
  expect(salary).toHaveAttribute("href", "/personal/income/1")
  expect(within(salary).getByText("$ 1.200.000")).toBeInTheDocument()
  expect(within(salary).getByText("Mensual · Próximo cobro: 31 dic")).toBeInTheDocument()
  expect(within(salary).getByText("Entra en Cuenta sueldo · Con aguinaldo")).toBeInTheDocument()

  const other = screen.getByRole("link", { name: "Editar Otro" })
  expect(within(other).getByText("Cambia")).toBeInTheDocument()
  expect(within(other).getByText("Promedio $ 500.000")).toBeInTheDocument()
  expect(within(other).getByText("Sin fecha fija")).toBeInTheDocument()

  expect(within(screen.getByRole("link", { name: "Editar Alquiler" })).getByText("Cambia")).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Agregar ingreso" })).toHaveAttribute("href", "/personal/income/new")
})

test("si falla la carga ofrece reintentar", async () => {
  const user = userEvent.setup()
  const { recover } = setup({ listFails: true, incomes: [income("1")] })

  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar tus ingresos.")
  recover()
  await user.click(screen.getByRole("button", { name: "Reintentar" }))
  expect(await screen.findByRole("link", { name: "Editar Sueldo" })).toBeInTheDocument()
})

test("el alta pide primero el tipo y después los datos", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ incomes: [income("1")] })

  await user.click(await screen.findByRole("link", { name: "Agregar ingreso" }))
  const picker = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  await user.click(within(picker).getByRole("link", { name: /Jubilación/ }))

  await waitFor(() => expect(screen.queryByRole("link", { name: /Jubilación/ })).not.toBeInTheDocument())
  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  await user.type(within(dialog).getByLabelText("Importe"), "800000")
  await pickDate(user, /20 de diciembre/i)
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toMatchObject({ kind: "pension", amount_cents: 80000000, has_bonus: false })
})

test("agrega un sueldo con aguinaldo", async () => {
  const user = userEvent.setup()
  const { calls, router } = setup({ path: "/personal/income/new?kind=salary" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  await user.type(within(dialog).getByLabelText("Importe"), "1200000")
  await pickDate(user, /20 de diciembre/i)
  await user.click(within(dialog).getByRole("switch", { name: "Cobro aguinaldo" }))
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]).toEqual({
    method: "POST",
    url: "/api/personal/income-sources",
    body: {
      kind: "salary",
      name: "",
      amount_kind: "fixed",
      amount_cents: 120000000,
      currency: "ARS",
      frequency: "monthly",
      starts_on: "2026-12-20",
      deposit_to_id: null,
      has_bonus: true,
    },
  })
  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/income"))
})

test("el aguinaldo solo se ofrece en sueldo y jubilación", async () => {
  setup({ path: "/personal/income/new?kind=rent" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  expect(within(dialog).queryByRole("switch", { name: "Cobro aguinaldo" })).not.toBeInTheDocument()
})

test("sin fecha fija no pide la fecha y un monto que cambia lleva promedio opcional", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/income/new?kind=other" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  await user.click(within(dialog).getByRole("tab", { name: "Cambia" }))
  await user.click(within(dialog).getByRole("combobox", { name: "Frecuencia" }))
  await user.click(await screen.findByRole("option", { name: "Sin fecha fija" }))
  expect(within(dialog).queryByRole("button", { name: "Próximo cobro" })).not.toBeInTheDocument()
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toMatchObject({ kind: "other", amount_kind: "varies", amount_cents: null, frequency: "irregular", starts_on: null })
})

test("avisa lo que falta y no envía nada", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/income/new?kind=salary" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  expect(await within(dialog).findByText(/Escribí un importe mayor que 0/)).toBeInTheDocument()
  expect(within(dialog).getByText("Elegí la fecha del próximo cobro.")).toBeInTheDocument()
  expect(calls).toHaveLength(0)
})

test("un error del servidor se muestra y deja el diálogo abierto", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/income/new?kind=salary", write: () => new Response("{}", { status: 422 }) })

  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  await user.type(within(dialog).getByLabelText("Importe"), "1000")
  await pickDate(user, /20 de diciembre/i)
  await user.click(within(dialog).getByRole("button", { name: "Agregar" }))

  expect(await within(dialog).findByText(/No pudimos guardar el ingreso/)).toBeInTheDocument()
})

test("desde el segundo ingreso del mismo tipo el nombre queda a la vista", async () => {
  setup({ incomes: [income("1")], path: "/personal/income/new?kind=salary" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  expect(within(dialog).getByLabelText("Nombre (opcional)").closest("#income-more")).toBeNull()
})

test("el primero guarda el nombre y la cuenta dentro de Más opciones, y no ofrece tarjetas", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/income/new?kind=salary" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  // jsdom no aplica Tailwind: se comprueba la clase que esconde la sección
  expect(within(dialog).getByLabelText("Nombre (opcional)").closest("#income-more")).toHaveClass("hidden")
  await user.click(within(dialog).getByRole("button", { name: "Más opciones" }))
  expect(within(dialog).getByLabelText("Nombre (opcional)").closest("#income-more")).not.toHaveClass("hidden")
  await user.click(within(dialog).getByRole("combobox", { name: "Entra en" }))

  expect(await screen.findByRole("option", { name: "Cuenta sueldo" })).toBeInTheDocument()
  expect(screen.queryByRole("option", { name: "Visa" })).not.toBeInTheDocument()
})

test("agregar un medio desde el ingreso no ofrece tarjeta de crédito", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/income/new?kind=salary" })

  const dialog = await screen.findByRole("dialog", { name: "Agregar ingreso" })
  await user.click(within(dialog).getByRole("button", { name: "Más opciones" }))
  await user.click(within(dialog).getByRole("combobox", { name: "Entra en" }))
  await user.click(await screen.findByRole("option", { name: "Agregar medio" }))

  const add = await screen.findByRole("dialog", { name: "Agregar medio de pago" })
  expect(within(add).getByRole("tab", { name: "Cuenta" })).toBeInTheDocument()
  expect(within(add).getByRole("tab", { name: "Billetera" })).toBeInTheDocument()
  expect(within(add).queryByRole("tab", { name: "Crédito" })).not.toBeInTheDocument()
})

test("editar sin tocar la fecha ni la frecuencia conserva la fecha original", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ incomes: [income("1", { deposit_to_id: ACCOUNT })], path: "/personal/income/1" })

  const dialog = await screen.findByRole("dialog", { name: "Editar ingreso" })
  expect(within(dialog).getByLabelText("Importe")).toHaveValue("1.200.000")
  await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]).toMatchObject({
    method: "PATCH",
    url: "/api/personal/income-sources/1",
    body: { starts_on: "2026-10-31", deposit_to_id: ACCOUNT },
  })
})

test("elimina un ingreso después de confirmar", async () => {
  const user = userEvent.setup()
  const { calls, router } = setup({ incomes: [income("1")], path: "/personal/income/1" })

  const dialog = await screen.findByRole("dialog", { name: "Editar ingreso" })
  await user.click(within(dialog).getByRole("button", { name: "Eliminar" }))
  await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Eliminar" }))

  await waitFor(() => expect(calls).toEqual([{ method: "DELETE", url: "/api/personal/income-sources/1", body: undefined }]))
  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/income"))
})

test("un id que no existe vuelve a la lista", async () => {
  const { router } = setup({ incomes: [income("1")], path: "/personal/income/otro" })

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/income"))
})

test("bajo un hogar lleva a Ingresos de Personal", async () => {
  const { router } = setup({ path: `/households/${HOUSEHOLD_ID}/income` })

  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/income"))
})

const MONOTRIBUTO: Tax = { status: "monotributo", category: "C", fee_cents: 3000000, fee_due_day: 20, fee_in_expenses: true, no_income: false }

test("muestra la condición fiscal guardada, sin facturar por defecto", async () => {
  setup()

  expect(await screen.findByRole("button", { name: "No facturo" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("button", { name: "Monotributo" })).toHaveAttribute("aria-pressed", "false")
  expect(screen.getByRole("button", { name: "Responsable inscripto" })).toHaveAttribute("aria-pressed", "false")
})

test("el monotributo muestra su resumen con Editar", async () => {
  setup({ tax: MONOTRIBUTO })

  expect(await screen.findByText("Categoría C · Cuota $ 30.000 · vence el 20 · Sumada a tus gastos")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Monotributo" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("link", { name: "Editar monotributo" })).toHaveAttribute("href", "/personal/income/monotributo")
})

test("responsable inscripto se guarda al elegirlo", async () => {
  const user = userEvent.setup()
  const { calls } = setup()

  await user.click(await screen.findByRole("button", { name: "Responsable inscripto" }))

  await waitFor(() => expect(calls).toEqual([{ method: "PUT", url: "/api/personal/tax-profile", body: { status: "registered" } }]))
})

test("elegir monotributo abre su diálogo y guarda con la cuota sumada a los gastos", async () => {
  const user = userEvent.setup()
  const { calls, router } = setup()

  await user.click(await screen.findByRole("button", { name: "Monotributo" }))
  const dialog = await screen.findByRole("dialog", { name: "Monotributo" })
  await user.click(within(dialog).getByRole("combobox", { name: "Categoría" }))
  await user.click(await screen.findByRole("option", { name: "Categoría C" }))
  await user.type(within(dialog).getByLabelText("Cuota mensual (opcional)"), "30000")
  await user.click(within(dialog).getByRole("combobox", { name: "Día de vencimiento (opcional)" }))
  await user.click(await screen.findByRole("option", { name: "Día 20" }))
  await user.click(within(dialog).getByRole("switch", { name: "Sumar la cuota a tus gastos" }))
  await user.click(within(dialog).getByRole("button", { name: "Guardar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]).toEqual({
    method: "PUT",
    url: "/api/personal/tax-profile",
    body: { status: "monotributo", category: "C", fee_cents: 3000000, fee_due_day: 20, add_fee_to_expenses: true },
  })
  await waitFor(() => expect(router.state.location.pathname).toBe("/personal/income"))
})

test("el monotributo pide la categoría", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/income/monotributo" })

  const dialog = await screen.findByRole("dialog", { name: "Monotributo" })
  await user.click(within(dialog).getByRole("button", { name: "Guardar" }))

  expect(await within(dialog).findByText("Elegí tu categoría.")).toBeInTheDocument()
  expect(calls).toHaveLength(0)
})

test("no deja sumar la cuota a los gastos sin importe ni día", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/income/monotributo" })

  const dialog = await screen.findByRole("dialog", { name: "Monotributo" })
  await user.click(within(dialog).getByRole("combobox", { name: "Categoría" }))
  await user.click(await screen.findByRole("option", { name: "Categoría A" }))
  await user.click(within(dialog).getByRole("switch", { name: "Sumar la cuota a tus gastos" }))
  await user.click(within(dialog).getByRole("button", { name: "Guardar" }))

  expect(await within(dialog).findByText("Para sumar la cuota escribí el importe y el día.")).toBeInTheDocument()
  expect(calls).toHaveLength(0)
})

test("editar el monotributo trae lo guardado", async () => {
  setup({ tax: MONOTRIBUTO, path: "/personal/income/monotributo" })

  const dialog = await screen.findByRole("dialog", { name: "Monotributo" })
  expect(within(dialog).getByRole("combobox", { name: "Categoría" })).toHaveTextContent("Categoría C")
  expect(within(dialog).getByLabelText("Cuota mensual (opcional)")).toHaveValue("30.000")
  expect(within(dialog).getByRole("combobox", { name: "Día de vencimiento (opcional)" })).toHaveTextContent("Día 20")
  expect(within(dialog).getByRole("switch", { name: "Sumar la cuota a tus gastos" })).toBeChecked()
})

test("dejar el monotributo con la cuota en los gastos pide confirmar", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ tax: MONOTRIBUTO })

  await user.click(await screen.findByRole("button", { name: "No facturo" }))
  const confirm = await screen.findByRole("alertdialog", { name: "Dejar el monotributo" })
  expect(calls).toHaveLength(0)
  await user.click(within(confirm).getByRole("button", { name: "Quitar" }))

  await waitFor(() => expect(calls).toEqual([{ method: "PUT", url: "/api/personal/tax-profile", body: { status: "none", no_income: false } }]))
})

test("dejar el monotributo sin la cuota en los gastos no pregunta", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ tax: { ...MONOTRIBUTO, fee_in_expenses: false } })

  await user.click(await screen.findByRole("button", { name: "Responsable inscripto" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
})

test("sin ingresos se puede marcar que no tenés ingresos propios", async () => {
  const user = userEvent.setup()
  const { calls } = setup()

  await user.click(await screen.findByRole("switch", { name: "No tengo ingresos propios" }))

  await waitFor(() => expect(calls).toEqual([{ method: "PUT", url: "/api/personal/tax-profile", body: { status: "none", no_income: true } }]))
})

test("con ingresos o con una condición fiscal no se ofrece no tener ingresos propios", async () => {
  setup({ incomes: [income("1")] })
  await screen.findByRole("link", { name: "Editar Sueldo" })
  expect(screen.queryByRole("switch", { name: "No tengo ingresos propios" })).not.toBeInTheDocument()
})

test("si falla la condición fiscal ofrece reintentar", async () => {
  const user = userEvent.setup()
  const { recoverTax } = setup({ taxFails: true })

  expect(await screen.findByText("No pudimos cargar tu condición fiscal.")).toBeInTheDocument()
  recoverTax()
  await user.click(screen.getAllByRole("button", { name: "Reintentar" }).at(-1) ?? document.body)
  expect(await screen.findByRole("button", { name: "No facturo" })).toHaveAttribute("aria-pressed", "true")
})
