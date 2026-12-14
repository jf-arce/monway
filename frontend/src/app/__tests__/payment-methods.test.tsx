import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, expect, test, vi } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"
import { MOBILE_WIDTH, setViewportWidth } from "@/testing/viewport"

const HOUSEHOLD_ID = "6f1c1f0e-2b7e-4f5c-9a43-1f3c8d5e7a10"

type Method = { id: string; kind: string; name: string; provider: string; bank: string; last4: string; closing_day: number | null; due_day: number | null }

const method = (id: string, kind: string, name: string, extra: Partial<Method> = {}): Method => ({
  id,
  kind,
  name,
  provider: "",
  bank: "",
  last4: "",
  closing_day: null,
  due_day: null,
  ...extra,
})

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

type Setup = {
  methods?: Method[]
  path?: string
  // Respuesta a las escrituras: por defecto salen bien
  write?: (method: string, url: string, body: unknown) => Response
  listFails?: boolean
}

function setup({ methods = [], path = "/personal/payment-methods", write, listFails }: Setup = {}) {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  const calls: { method: string; url: string; body: unknown }[] = []
  let current = methods
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const verb = init?.method ?? "GET"
    if (verb !== "GET") {
      const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined
      calls.push({ method: verb, url, body })
      if (write) return write(verb, url, body)
      if (verb === "DELETE") {
        current = current.filter((item) => !url.endsWith(item.id))
        return new Response(null, { status: 204 })
      }
      return Response.json(method("new", "account", "Nuevo"), { status: 201 })
    }
    const responses: Record<string, () => Response> = {
      "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
      "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
      "GET /api/households": () => Response.json([]),
      "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
      "GET /api/personal/payment-methods": () => (listFails ? new Response("{}", { status: 500 }) : Response.json(current)),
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
  return { router, calls }
}

test("sin medios muestra el estado vacío y el efectivo apagado", async () => {
  setup()

  expect(await screen.findByText("Todavía no cargaste medios de pago")).toBeInTheDocument()
  expect(screen.getByRole("switch", { name: "Pago en efectivo" })).not.toBeChecked()
})

test("lista los medios por grupo con su detalle", async () => {
  setup({
    methods: [
      method("a", "account", "Cuenta sueldo", { last4: "1234" }),
      method("c", "credit_card", "Visa", { closing_day: 25, due_day: 5 }),
      method("k", "cash", "Efectivo"),
    ],
  })

  expect(await screen.findByText("Termina en 1234")).toBeInTheDocument()
  expect(screen.getByText("Cierra el 25 · Vence el 5")).toBeInTheDocument()
  expect(screen.getByRole("switch", { name: "Pago en efectivo" })).toBeChecked()
})

test("si falla la carga, avisa y deja reintentar", async () => {
  setup({ listFails: true })

  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar tus medios de pago.")
  expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument()
})

test("agrega una tarjeta con sus días", async () => {
  const user = userEvent.setup()
  const { calls } = setup()

  await user.click(await screen.findByRole("link", { name: "Agregar medio" }))
  await user.click(await screen.findByRole("tab", { name: "Crédito" }))
  await user.click(screen.getByRole("combobox", { name: "Marca de la tarjeta" }))
  await user.click(await screen.findByRole("option", { name: "Visa" }))
  await user.type(screen.getByLabelText("Últimos 4 dígitos (opcional)"), "4321")
  await user.click(screen.getByRole("combobox", { name: "Día de cierre (opcional)" }))
  await user.click(await screen.findByRole("option", { name: "Día 25" }))
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText("Medio de pago agregado")).toBeInTheDocument()
  expect(calls).toEqual([
    {
      method: "POST",
      url: "/api/personal/payment-methods",
      body: { kind: "credit_card", name: "Visa", provider: "visa", bank: "", last4: "4321", closing_day: 25, due_day: null },
    },
  ])
})

test("una cuenta no manda días y explica para qué sirve", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  expect(await screen.findByText("Caja de ahorro o cuenta corriente. Sirve para gastos con débito o transferencia.")).toBeInTheDocument()
  await user.type(screen.getByLabelText("Nombre"), "Cuenta sueldo")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toEqual({ kind: "account", name: "Cuenta sueldo", bank: "", last4: "" })
})

test.each([
  ["4111 1111 1111 1111", "No escribas el número completo. Alcanza con el nombre y los últimos 4 dígitos."],
  ["", "Escribí el nombre."],
])("el nombre %j no se manda", async (name, message) => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  const input = await screen.findByLabelText("Nombre")
  if (name) await user.type(input, name)
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText(message)).toBeInTheDocument()
  expect(calls).toEqual([])
})

test("los últimos 4 dígitos ignoran lo que no sea un número", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/payment-methods/new" })

  const last4 = await screen.findByLabelText("Últimos 4 dígitos (opcional)")
  await user.type(last4, "1a2-3b4x5")

  expect(last4).toHaveValue("1234")
})

test("los últimos 4 dígitos incompletos no se mandan", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  await user.type(await screen.findByLabelText("Nombre"), "Cuenta")
  await user.type(screen.getByLabelText("Últimos 4 dígitos (opcional)"), "12")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText("Escribí 4 dígitos.")).toBeInTheDocument()
  expect(calls).toEqual([])
})

test("si el servidor rechaza el medio, lo explica y conserva lo escrito", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/payment-methods/new", write: () => new Response("{}", { status: 422 }) })

  await user.type(await screen.findByLabelText("Nombre"), "Cuenta")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText("No pudimos guardar el medio de pago. Revisá los datos y probá de nuevo.")).toBeInTheDocument()
  expect(screen.getByLabelText("Nombre")).toHaveValue("Cuenta")
})

test("edita un medio sin poder cambiar su tipo", async () => {
  const user = userEvent.setup()
  const { calls } = setup({
    methods: [method("c1", "credit_card", "Visa", { closing_day: 25 })],
    path: "/personal/payment-methods/c1",
  })

  const name = await screen.findByLabelText("Nombre")
  expect(screen.queryByRole("tab")).not.toBeInTheDocument()
  await user.clear(name)
  await user.type(name, "Visa Gold")
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }))

  expect(await screen.findByText("Cambios guardados")).toBeInTheDocument()
  expect(calls).toEqual([
    {
      method: "PATCH",
      url: "/api/personal/payment-methods/c1",
      body: { kind: "credit_card", name: "Visa Gold", provider: "", bank: "", last4: "", closing_day: 25, due_day: null },
    },
  ])
})

test("el lápiz de una fila abre su edición y la fila no es un enlace", async () => {
  const user = userEvent.setup()
  const { router } = setup({ methods: [method("a1", "account", "Cuenta sueldo")] })

  expect(screen.queryByRole("link", { name: /Cuenta sueldo/ })).not.toBeInTheDocument()
  await user.click(await screen.findByRole("link", { name: "Editar Cuenta sueldo" }))

  expect(await screen.findByLabelText("Nombre")).toHaveValue("Cuenta sueldo")
  expect(router.state.location.pathname).toBe("/personal/payment-methods/a1")
})

test("el tachito de una fila elimina el medio después de confirmar", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ methods: [method("a1", "account", "Cuenta sueldo")] })

  await user.click(await screen.findByRole("button", { name: "Eliminar Cuenta sueldo" }))
  await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Eliminar" }))

  await waitFor(() => expect(calls).toEqual([{ method: "DELETE", url: "/api/personal/payment-methods/a1", body: undefined }]))
})

test("un medio en uso no se elimina y dice por qué", async () => {
  const user = userEvent.setup()
  setup({
    methods: [method("a1", "account", "Cuenta sueldo")],
    write: () => new Response("{}", { status: 409 }),
  })

  await user.click(await screen.findByRole("button", { name: "Eliminar Cuenta sueldo" }))
  await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Eliminar" }))

  expect(await within(screen.getByRole("alertdialog")).findByRole("alert")).toHaveTextContent("Lo usan gastos o ingresos")
})

test("el efectivo se prende y se apaga desde su fila", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ methods: [method("k1", "cash", "Efectivo")] })

  await user.click(await screen.findByRole("switch", { name: "Pago en efectivo" }))

  expect(calls).toEqual([{ method: "DELETE", url: "/api/personal/payment-methods/k1", body: undefined }])
})

test("un id que no existe vuelve a la lista", async () => {
  const { router } = setup({ path: "/personal/payment-methods/nope" })

  expect(await screen.findByText("Todavía no cargaste medios de pago")).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/payment-methods")
})

test("bajo un hogar redirige a los medios de Personal", async () => {
  const { router } = setup({ path: `/households/${HOUSEHOLD_ID}/payment-methods` })

  expect(await screen.findByRole("heading", { name: "Medios de pago" })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe("/personal/payment-methods")
})

test("Más lleva a los medios de pago", async () => {
  setViewportWidth(MOBILE_WIDTH)
  const user = userEvent.setup()
  const { router } = setup({ path: "/personal/more" })

  await user.click(await screen.findByRole("link", { name: "Medios de pago" }))

  expect(router.state.location.pathname).toBe("/personal/payment-methods")
})

test("una billetera se elige de la lista y se manda con su nombre y su proveedor", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("tab", { name: "Billetera" }))
  await user.click(screen.getByRole("combobox", { name: "Billetera" }))
  await user.click(await screen.findByRole("option", { name: "Mercado Pago" }))
  expect(screen.getByLabelText("Nombre")).toHaveValue("Mercado Pago")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toEqual({ kind: "wallet", name: "Mercado Pago", provider: "mercado_pago", last4: "" })
})

test("la lista de billeteras se filtra escribiendo y encuentra ARQ por su nombre anterior", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("tab", { name: "Billetera" }))
  await user.click(screen.getByRole("combobox", { name: "Billetera" }))
  await user.type(await screen.findByRole("combobox", { name: "Buscar" }), "dolar app")

  expect(await screen.findByRole("option", { name: "ARQ (DolarApp)" })).toBeInTheDocument()
  expect(screen.queryByRole("option", { name: "Ualá" })).not.toBeInTheDocument()
})

test("con Otra aparece el nombre para escribirlo a mano y el proveedor va vacío", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("tab", { name: "Billetera" }))
  await user.click(screen.getByRole("combobox", { name: "Billetera" }))
  await user.click(await screen.findByRole("option", { name: "Otra" }))
  await user.type(await screen.findByLabelText("Nombre"), "Mi billetera")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toEqual({ kind: "wallet", name: "Mi billetera", provider: "", last4: "" })
})

test("una billetera sin elegir no se manda", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("tab", { name: "Billetera" }))
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText("Elegí una opción o Otra.")).toBeInTheDocument()
  expect(calls).toEqual([])
})

test("al editar, la billetera conserva su opción elegida", async () => {
  const user = userEvent.setup()
  const { calls } = setup({
    methods: [method("w1", "wallet", "Ualá", { provider: "uala" })],
    path: "/personal/payment-methods/w1",
  })

  expect(await screen.findByRole("combobox", { name: "Billetera: Ualá" })).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toEqual({ kind: "wallet", name: "Ualá", provider: "uala", last4: "" })
})

test("la lista muestra el logo de la billetera elegida", async () => {
  setup({ methods: [method("w1", "wallet", "Mercado Pago", { provider: "mercado_pago" })] })

  await screen.findByText("Mercado Pago")

  expect(document.querySelector('img[src="/provider-logos/mercado_pago.svg"]')).toBeInTheDocument()
})

test("una cuenta con banco sugiere el nombre y manda el banco", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("combobox", { name: "Banco (opcional): Sin banco" }))
  await user.click(await screen.findByRole("option", { name: "Galicia" }))

  expect(screen.getByLabelText("Nombre")).toHaveValue("Galicia")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toEqual({ kind: "account", name: "Galicia", bank: "galicia", last4: "" })
})

test("una tarjeta compone el nombre con la marca y el banco, y se puede cambiar", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("tab", { name: "Crédito" }))
  await user.click(screen.getByRole("combobox", { name: "Marca de la tarjeta" }))
  await user.click(await screen.findByRole("option", { name: "Visa" }))
  await user.click(screen.getByRole("combobox", { name: "Banco emisor (opcional): Sin banco" }))
  await user.click(await screen.findByRole("option", { name: "Banco Provincia" }))

  const name = screen.getByLabelText("Nombre")
  expect(name).toHaveValue("Visa Banco Provincia")
  await user.clear(name)
  await user.type(name, "Visa sueldo")
  await user.click(screen.getByRole("combobox", { name: "Banco emisor (opcional): Banco Provincia" }))
  await user.click(await screen.findByRole("option", { name: "Galicia" }))

  expect(name).toHaveValue("Visa sueldo")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toEqual({
    kind: "credit_card",
    name: "Visa sueldo",
    provider: "visa",
    bank: "galicia",
    last4: "",
    closing_day: null,
    due_day: null,
  })
})

test("el banco se puede quitar con Sin banco", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ methods: [method("a1", "account", "Galicia", { bank: "galicia" })], path: "/personal/payment-methods/a1" })

  await user.click(await screen.findByRole("combobox", { name: "Banco (opcional): Galicia" }))
  await user.click(await screen.findByRole("option", { name: "Sin banco" }))
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toEqual({ kind: "account", name: "Galicia", bank: "", last4: "" })
})

test("la lista muestra el logo del banco en una tarjeta y en una cuenta", async () => {
  setup({
    methods: [
      method("c1", "credit_card", "Visa Galicia", { provider: "visa", bank: "galicia" }),
      method("a1", "account", "Cuenta Santander", { bank: "santander" }),
    ],
  })

  await screen.findByText("Visa Galicia")

  expect(document.querySelector('img[src="/provider-logos/bank_galicia.png"]')).toBeInTheDocument()
  expect(document.querySelector('img[src="/provider-logos/bank_santander.png"]')).toBeInTheDocument()
  expect(document.querySelector('img[src="/provider-logos/visa.svg"]')).not.toBeInTheDocument()
})

test("la marca de la tarjeta es obligatoria", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("tab", { name: "Crédito" }))
  await user.type(screen.getByLabelText("Nombre"), "Mi tarjeta")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  expect(await screen.findByText("Elegí una opción o Otra.")).toBeInTheDocument()
  expect(calls).toEqual([])
})

test("la ayuda debajo de las pestañas cambia con el tipo", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/payment-methods/new" })

  expect(await screen.findByText(/Caja de ahorro o cuenta corriente/)).toBeInTheDocument()
  await user.click(screen.getByRole("tab", { name: "Crédito" }))
  expect(screen.getByText(/resumen de la tarjeta/)).toBeInTheDocument()
  expect(screen.queryByText(/Caja de ahorro/)).not.toBeInTheDocument()
  await user.click(screen.getByRole("tab", { name: "Billetera" }))
  expect(screen.getByText(/Billeteras virtuales/)).toBeInTheDocument()
})

test("una billetera de la lista completa el nombre y se puede cambiar para cargarla más de una vez", async () => {
  const user = userEvent.setup()
  const { calls } = setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("tab", { name: "Billetera" }))
  await user.click(screen.getByRole("combobox", { name: "Billetera" }))
  await user.click(await screen.findByRole("option", { name: "ARQ (DolarApp)" }))
  expect(screen.getByLabelText("Nombre")).toHaveValue("ARQ (DolarApp)")

  await user.clear(screen.getByLabelText("Nombre"))
  await user.type(screen.getByLabelText("Nombre"), "ARQ global")
  await user.click(screen.getByRole("button", { name: "Agregar" }))

  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0]?.body).toEqual({ kind: "wallet", name: "ARQ global", provider: "arq", last4: "" })
})

test("pasar de una billetera de la lista a Otra vacía el nombre sugerido", async () => {
  const user = userEvent.setup()
  setup({ path: "/personal/payment-methods/new" })

  await user.click(await screen.findByRole("tab", { name: "Billetera" }))
  await user.click(screen.getByRole("combobox", { name: "Billetera" }))
  await user.click(await screen.findByRole("option", { name: "Ualá" }))
  await user.click(screen.getByRole("combobox", { name: "Billetera: Ualá" }))
  await user.click(await screen.findByRole("option", { name: "Otra" }))

  expect(screen.getByLabelText("Nombre")).toHaveValue("")
})

const MANY_METHODS = [
  method("a1", "account", "Cuenta sueldo"),
  method("a2", "account", "Caja de ahorro"),
  method("c1", "credit_card", "Visa Banco Provincia"),
  method("w1", "wallet", "Mercado Pago"),
  method("w2", "wallet", "Ualá"),
]

test("con pocos medios no muestra los filtros", async () => {
  setup({ methods: MANY_METHODS.slice(0, 4) })

  await screen.findByText("Cuenta sueldo")
  expect(screen.queryByRole("searchbox", { name: "Buscar medios de pago" })).not.toBeInTheDocument()
})

test("busca por nombre sin importar mayúsculas ni tildes", async () => {
  const user = userEvent.setup()
  setup({ methods: MANY_METHODS })

  await user.type(await screen.findByRole("searchbox", { name: "Buscar medios de pago" }), "uala")

  expect(screen.getByText("Ualá")).toBeInTheDocument()
  expect(screen.queryByText("Mercado Pago")).not.toBeInTheDocument()
  expect(screen.queryByRole("heading", { name: "Cuentas" })).not.toBeInTheDocument()
})

test("filtra por tipo y combina con el buscador", async () => {
  const user = userEvent.setup()
  setup({ methods: MANY_METHODS })

  await user.click(await screen.findByRole("combobox", { name: "Filtrar por tipo" }))
  await user.click(await screen.findByRole("option", { name: "Billetera" }))
  await user.keyboard("{Escape}")

  expect(screen.getByText("Mercado Pago")).toBeInTheDocument()
  expect(screen.queryByText("Cuenta sueldo")).not.toBeInTheDocument()

  await user.type(screen.getByRole("searchbox", { name: "Buscar medios de pago" }), "mercado")
  expect(screen.queryByText("Ualá")).not.toBeInTheDocument()
})

test("sin coincidencias avisa y permite limpiar los filtros", async () => {
  const user = userEvent.setup()
  setup({ methods: MANY_METHODS })

  await user.type(await screen.findByRole("searchbox", { name: "Buscar medios de pago" }), "zzz")
  expect(screen.getByText("No hay medios que coincidan")).toBeInTheDocument()

  await user.click(screen.getByRole("button", { name: "Limpiar filtros" }))
  expect(screen.getByText("Cuenta sueldo")).toBeInTheDocument()
  expect(screen.getByRole("searchbox", { name: "Buscar medios de pago" })).toHaveValue("")
})
