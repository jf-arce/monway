import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { SignupForm } from "@/features/auth/components/signup-form"
import { ERRORS } from "@/features/auth/constants"

function renderForm() {
  const onSubmit = vi.fn()
  const user = userEvent.setup()
  render(<SignupForm onSubmit={onSubmit} />)

  return {
    user,
    onSubmit,
    field: (name: string) => screen.getByRole("textbox", { name }),
    submit: () => user.click(screen.getByRole("button", { name: "Crear cuenta" })),
    async fillRequired() {
      await user.type(this.field("Nombre"), "Ana")
      await user.type(this.field("Apellido"), "Paz")
      await user.type(this.field("Correo"), "ana@example.com")
      await user.type(screen.getByLabelText("Contraseña"), "Clave-larga-93")
      await user.click(screen.getByRole("switch", { name: /Acepto los términos/ }))
    },
  }
}

test("marca lo que falta y no envía", async () => {
  const { onSubmit, field, submit } = renderForm()

  await submit()

  expect(await screen.findByText(ERRORS.firstNameRequired)).toBeInTheDocument()
  expect(screen.getByText(ERRORS.emailRequired)).toBeInTheDocument()
  expect(screen.getByText(ERRORS.termsRequired)).toBeInTheDocument()
  expect(field("Nombre")).toHaveFocus()
  expect(field("Teléfono (opcional)")).not.toHaveAttribute("aria-invalid")
  expect(onSubmit).not.toHaveBeenCalled()
})

test("envía sin teléfono", async () => {
  const form = renderForm()
  await form.fillRequired()

  await form.submit()

  expect(form.onSubmit.mock.calls[0]?.[0]).toMatchObject({ first_name: "Ana", phone: "" })
})

test("envía el celular argentino con el 9", async () => {
  const form = renderForm()
  await form.fillRequired()
  await form.user.type(form.field("Teléfono (opcional)"), "1123456789")

  await form.submit()

  expect(form.onSubmit.mock.calls[0]?.[0]).toMatchObject({ phone: "+5491123456789" })
})

test("pide la característica si el celular empieza con 15", async () => {
  const form = renderForm()
  await form.fillRequired()
  await form.user.type(form.field("Teléfono (opcional)"), "1523456789")

  await form.submit()

  expect(await screen.findByText(ERRORS.phoneAreaCode)).toBeInTheDocument()
  expect(form.onSubmit).not.toHaveBeenCalled()
})

test("avisa al salir del campo y saca el aviso apenas se corrige", async () => {
  const { user, field } = renderForm()
  await user.type(field("Correo"), "ana@")
  expect(screen.queryByText(ERRORS.emailInvalid)).not.toBeInTheDocument()

  await user.tab()
  expect(await screen.findByText(ERRORS.emailInvalid)).toBeInTheDocument()

  await user.type(field("Correo"), "example.com")
  expect(screen.queryByText(ERRORS.emailInvalid)).not.toBeInTheDocument()
})

test("después de un envío, el teléfono tampoco avisa hasta salir del campo", async () => {
  const { user, field, submit } = renderForm()
  await submit()

  await user.type(field("Teléfono (opcional)"), "1123")
  expect(screen.queryByText(ERRORS.phoneInvalid)).not.toBeInTheDocument()

  await user.tab()
  expect(await screen.findByText(ERRORS.phoneInvalid)).toBeInTheDocument()
})

test("avisa si se envía con Enter desde un teléfono incompleto", async () => {
  const form = renderForm()
  await form.fillRequired()

  await form.user.type(form.field("Teléfono (opcional)"), "1123{Enter}")

  expect(await screen.findByText(ERRORS.phoneInvalid)).toBeInTheDocument()
  expect(form.onSubmit).not.toHaveBeenCalled()
})

test("busca el país por código", async () => {
  const form = renderForm()
  await form.fillRequired()

  await form.user.click(screen.getByRole("combobox", { name: /País: Argentina/ }))
  await form.user.type(await screen.findByRole("combobox", { name: "Buscar país o código" }), "598")
  await form.user.click(screen.getByRole("option", { name: /Uruguay/ }))
  await form.user.type(form.field("Teléfono (opcional)"), "99123456")
  await form.submit()

  expect(form.onSubmit.mock.calls[0]?.[0]).toMatchObject({ phone: "+59899123456" })
})
