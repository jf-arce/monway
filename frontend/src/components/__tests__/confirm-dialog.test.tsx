import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import { ConfirmDialog } from "@/components/confirm-dialog"

function Harness({ onConfirm }: { onConfirm: () => Promise<void> }) {
  const [open, setOpen] = useState(true)
  return (
    <>
      <p>{open ? "abierto" : "cerrado"}</p>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Quitar del hogar"
        description="Pierde el acceso enseguida."
        confirmLabel="Quitar"
        cancelLabel="Cancelar"
        onConfirm={onConfirm}
        errorMessage={(error) => (error instanceof Error ? error.message : "Error")}
      />
    </>
  )
}

test("cancelar cierra sin ejecutar la acción", async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn().mockResolvedValue(undefined)
  render(<Harness onConfirm={onConfirm} />)

  await user.click(await screen.findByRole("button", { name: "Cancelar" }))

  expect(onConfirm).not.toHaveBeenCalled()
  expect(await screen.findByText("cerrado")).toBeInTheDocument()
})

test("confirmar ejecuta la acción y cierra", async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn().mockResolvedValue(undefined)
  render(<Harness onConfirm={onConfirm} />)

  await user.click(await screen.findByRole("button", { name: "Quitar" }))

  expect(onConfirm).toHaveBeenCalledOnce()
  expect(await screen.findByText("cerrado")).toBeInTheDocument()
})

test("si la acción falla queda abierto y muestra el error", async () => {
  const user = userEvent.setup()
  render(<Harness onConfirm={vi.fn().mockRejectedValue(new Error("No pudimos quitarla"))} />)

  await user.click(await screen.findByRole("button", { name: "Quitar" }))

  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos quitarla")
  expect(screen.getByText("abierto")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Quitar" })).toBeEnabled()
})
