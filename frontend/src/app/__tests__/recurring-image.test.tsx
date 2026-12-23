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
import { mockFetch } from "@/testing/mock-fetch"

// jsdom no dibuja en canvas
vi.mock("@/features/recurring-expenses/utils/resize-image", () => ({
  resizeImage: async () => new Blob(["chica"], { type: "image/webp" }),
}))

const LIST = "/personal/expenses/recurring"
const IMAGE_URL = "/api/personal/recurring-expenses/luz/image?v=abc"

type Recurring = components["schemas"]["RecurringExpenseOut"]

const light: Recurring = {
  id: "luz",
  name: "Luz",
  category_id: "servicios",
  amount_kind: "fixed",
  amount_cents: 1000,
  currency: "ARS",
  frequency: "monthly",
  starts_on: "2026-01-20",
  next_due_on: "2026-12-20",
  pending_count: 1,
  is_auto_debit: false,
  payment_method_id: null,
  paid_on: null,
  image_url: null,
}

beforeEach(() => {
  URL.createObjectURL = () => "blob:vista-previa"
  URL.revokeObjectURL = () => {}
  queryClient.setDefaultOptions({ queries: { retry: false } })
})

afterEach(() => {
  toast.dismiss()
  vi.unstubAllGlobals()
  queryClient.clear()
  queryClient.setDefaultOptions({})
})

function setup({ path = LIST, expense = light }: { path?: string; expense?: Recurring } = {}) {
  let current = expense
  const calls: string[] = []
  mockFetch({
    "GET /_allauth/browser/v1/auth/session": () => Response.json({ data: { user: { email: "ana@example.com" } } }),
    "GET /api/users/me": () => Response.json({ first_name: "Ana", last_name: "Paz", email: "ana@example.com", avatar_url: null }),
    "GET /api/households": () => Response.json([]),
    "GET /api/personal": () => Response.json({ kind: "personal", name: "Personal", role: null }),
    "GET /api/personal/recurring-expenses": () => Response.json([current]),
    "GET /api/personal/recurring-expenses/summary": () =>
      Response.json({ pending_ars_cents: 1000, pending_usd_cents: 0, paid_ars_cents: 0, paid_usd_cents: 0, missing_amount_count: 0 }),
    "GET /api/personal/recurring-expenses/luz/amounts": () => Response.json([]),
    "GET /api/categories": () => Response.json([{ id: "servicios", slug: "servicios", name: "Servicios", icon: "zap" }]),
    "GET /api/personal/payment-methods": () => Response.json([]),
    "POST /api/personal/recurring-expenses/luz/image": () => {
      calls.push("POST")
      current = { ...current, image_url: IMAGE_URL }
      return Response.json(current)
    },
    "DELETE /api/personal/recurring-expenses/luz/image": () => {
      calls.push("DELETE")
      current = { ...current, image_url: null }
      return new Response(null, { status: 204 })
    },
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, calls, user: userEvent.setup({ applyAccept: false }) }
}

const photo = () => new File(["foto"], "foto.png", { type: "image/png" })
const editDialog = () => screen.findByRole("dialog", { name: "Editar gasto" })

async function openImageDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(within(await editDialog()).getByRole("button", { name: "Personalizar imagen de Luz" }))
  return screen.findByRole("dialog", { name: "Personalizar imagen" })
}

test("el ícono de la edición abre el diálogo y la imagen se guarda sin cerrar la edición", async () => {
  const { user, calls, router } = setup({ path: `${LIST}/luz` })
  const dialog = await openImageDialog(user)
  expect(within(dialog).getByRole("button", { name: "Guardar" })).toBeDisabled()
  expect(within(dialog).queryByRole("button", { name: "Quitar imagen" })).not.toBeInTheDocument()

  await user.upload(within(dialog).getByLabelText("Subir imagen"), photo())
  expect(await within(dialog).findByRole("img", { name: "Vista previa" })).toHaveAttribute("src", "blob:vista-previa")
  await user.click(within(dialog).getByRole("button", { name: "Guardar" }))

  expect(await screen.findByText("Imagen guardada")).toBeInTheDocument()
  expect(calls).toEqual(["POST"])
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Personalizar imagen" })).not.toBeInTheDocument())
  expect(router.state.location.pathname).toBe(`${LIST}/luz`)
  const button = within(await editDialog()).getByRole("button", { name: "Personalizar imagen de Luz" })
  await waitFor(() => expect(button.querySelector("img")).toHaveAttribute("src", IMAGE_URL))
})

test("quitar la imagen vuelve al ícono de la categoría", async () => {
  const { user, calls } = setup({ path: `${LIST}/luz`, expense: { ...light, image_url: IMAGE_URL } })
  const dialog = await openImageDialog(user)

  await user.click(within(dialog).getByRole("button", { name: "Quitar imagen" }))

  expect(await screen.findByText("Imagen quitada")).toBeInTheDocument()
  expect(calls).toEqual(["DELETE"])
  const button = within(await editDialog()).getByRole("button", { name: "Personalizar imagen de Luz" })
  await waitFor(() => expect(button.querySelector("img")).toBeNull())
})

test("no acepta otro tipo de archivo", async () => {
  const { user } = setup({ path: `${LIST}/luz` })
  const dialog = await openImageDialog(user)

  await user.upload(within(dialog).getByLabelText("Subir imagen"), new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" }))

  expect(await within(dialog).findByRole("alert")).toHaveTextContent("Subí una imagen JPG, PNG o WebP.")
  expect(within(dialog).getByRole("button", { name: "Guardar" })).toBeDisabled()
})
