import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { expect, test } from "vitest"
import { CategoryPicker } from "@/components/category-picker"
import { MOBILE_WIDTH, setViewportWidth } from "@/testing/viewport"

const CATEGORIES = [
  { id: "1", name: "Supermercado", icon: "shopping-cart" },
  { id: "2", name: "Educación", icon: "graduation-cap" },
]

function Picker() {
  const [value, setValue] = useState("")
  return <CategoryPicker id="category" categories={CATEGORIES} value={value} onChange={setValue} />
}

test("en escritorio busca sin tildes en el desplegable y elige", async () => {
  const user = userEvent.setup()
  render(<Picker />)

  await user.click(screen.getByRole("combobox", { name: "Categoría" }))
  await user.type(await screen.findByRole("combobox", { name: "Buscar categoría" }), "educacion")
  await user.click(await screen.findByRole("option", { name: "Educación" }))

  expect(await screen.findByRole("combobox", { name: "Categoría: Educación" })).toBeInTheDocument()
})

test("en celular elige desde una hoja con buscador", async () => {
  setViewportWidth(MOBILE_WIDTH)
  const user = userEvent.setup()
  render(<Picker />)

  await user.click(screen.getByRole("button", { name: "Categoría" }))
  await user.type(await screen.findByRole("searchbox", { name: "Buscar categoría" }), "super")
  expect(screen.queryByRole("button", { name: "Educación" })).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Supermercado" }))

  expect(await screen.findByRole("button", { name: "Categoría: Supermercado" })).toBeInTheDocument()
})
