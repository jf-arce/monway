import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it } from "vitest"
import { DatePicker } from "@/components/date-picker"
import { MoneyInput } from "@/components/money-input"

function Money({ currency }: { currency?: "ARS" | "USD" }) {
  const [value, setValue] = useState("")
  return <MoneyInput aria-label="Monto" value={value} onValueChange={setValue} currency={currency} />
}

function Day({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <DatePicker id="day" value={value} onChange={setValue} />
      <output>{value}</output>
    </>
  )
}

describe("MoneyInput", () => {
  it("descarta lo que no es dígito, punto, coma o signo menos", async () => {
    render(<Money />)
    await userEvent.type(screen.getByLabelText("Monto"), "12a3,4x5")
    expect(screen.getByLabelText("Monto")).toHaveValue("123,45")
  })

  it("deja el signo menos para que se rechace en vez de volverlo positivo", async () => {
    render(<Money />)
    await userEvent.type(screen.getByLabelText("Monto"), "-5")
    expect(screen.getByLabelText("Monto")).toHaveValue("-5")
  })

  it.each([
    ["420000", "420.000"],
    ["1234567,8", "1.234.567,8"],
    ["420.000", "420.000"],
    ["1000.000", "1.000.000"],
    ["007", "7"],
    [",5", "0,5"],
  ])("pone los puntos mientras se escribe %s", async (typed, shown) => {
    render(<Money />)
    await userEvent.type(screen.getByLabelText("Monto"), typed)
    expect(screen.getByLabelText("Monto")).toHaveValue(shown)
  })

  it("los reacomoda al borrar", async () => {
    render(<Money />)
    await userEvent.type(screen.getByLabelText("Monto"), "1234{Backspace}")
    expect(screen.getByLabelText("Monto")).toHaveValue("123")
  })

  it("no mueve el cursor al final cuando se corrige en el medio", async () => {
    render(<Money />)
    const input = screen.getByLabelText("Monto")
    await userEvent.type(input, "1234")
    await userEvent.type(input, "56", { initialSelectionStart: 1, initialSelectionEnd: 1 })
    expect(input).toHaveValue("156.234")
  })

  it.each([
    ["1234.5", "1.234,50"],
    ["1234567.5", "1.234.567,50"],
  ])("toma como decimal el punto de otro teclado en %s", async (typed, shown) => {
    render(<Money />)
    await userEvent.type(screen.getByLabelText("Monto"), typed)
    await userEvent.tab()
    expect(screen.getByLabelText("Monto")).toHaveValue(shown)
  })

  it("acomoda un importe pegado", async () => {
    render(<Money />)
    await userEvent.click(screen.getByLabelText("Monto"))
    await userEvent.paste("1,234.56")
    await userEvent.tab()
    expect(screen.getByLabelText("Monto")).toHaveValue("1.234,56")
  })

  it("deja lo que no es un importe para que se vea el error", async () => {
    render(<Money />)
    await userEvent.type(screen.getByLabelText("Monto"), "1,2,3")
    await userEvent.tab()
    expect(screen.getByLabelText("Monto")).toHaveValue("1,2,3")
  })

  it("muestra el símbolo de la moneda", () => {
    render(<Money currency="USD" />)
    expect(screen.getByText("US$")).toBeInTheDocument()
  })
})

describe("DatePicker", () => {
  it("muestra la fecha elegida en español, sin correrla por la zona horaria", () => {
    render(<Day initial="2027-01-05" />)
    expect(screen.getByRole("button", { name: /5 de enero de 2027/ })).toBeInTheDocument()
  })

  it("elige un día y guarda yyyy-MM-dd", async () => {
    render(<Day initial="2027-01-05" />)
    await userEvent.click(screen.getByRole("button", { name: /5 de enero de 2027/ }))
    await userEvent.click(await screen.findByRole("button", { name: /20 de enero/i }))
    expect(screen.getByRole("status")).toHaveTextContent("2027-01-20")
  })
})
