import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, expect, test, vi } from "vitest"
import { Overlay } from "@/components/overlay"
import { MOBILE_WIDTH, setViewportWidth } from "@/testing/viewport"

afterEach(() => setViewportWidth(1280))

function setup(width: number) {
  setViewportWidth(width)
  const onOpenChange = vi.fn()
  render(
    <Overlay open onOpenChange={onOpenChange} title="Invitar" description="Elegí un rol">
      <button>Dentro</button>
    </Overlay>,
  )
  return onOpenChange
}

test("en celular es una hoja inferior", async () => {
  setup(MOBILE_WIDTH)

  const sheet = await screen.findByRole("dialog", { name: "Invitar" })
  expect(sheet).toHaveAttribute("data-slot", "sheet-content")
  expect(sheet).toHaveAttribute("data-side", "bottom")
})

test("en escritorio es un diálogo centrado", async () => {
  setup(1280)

  expect(await screen.findByRole("dialog", { name: "Invitar" })).toHaveAttribute("data-slot", "dialog-content")
})

test("la tablet usa la hoja", async () => {
  setup(1023)

  expect(await screen.findByRole("dialog", { name: "Invitar" })).toHaveAttribute("data-slot", "sheet-content")
})

test.each([
  ["celular", MOBILE_WIDTH],
  ["escritorio", 1280],
])("en %s tiene descripción, contenido y se cierra con Escape", async (_name, width) => {
  const user = userEvent.setup()
  const onOpenChange = setup(width)

  expect(await screen.findByRole("dialog", { name: "Invitar" })).toHaveAccessibleDescription("Elegí un rol")
  expect(screen.getByRole("button", { name: "Dentro" })).toBeInTheDocument()
  await user.keyboard("{Escape}")

  expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything())
})

test.each([
  ["celular", MOBILE_WIDTH],
  ["escritorio", 1280],
])("en %s el botón Cerrar lo cierra", async (_name, width) => {
  const user = userEvent.setup()
  const onOpenChange = setup(width)

  await user.click(await screen.findByRole("button", { name: "Cerrar" }))

  expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything())
})
