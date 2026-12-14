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

  it("ordena el importe al salir del campo", async () => {
    render(<Money />)
    await userEvent.type(screen.getByLabelText("Monto"), "420000")
    await userEvent.tab()
    expect(screen.getByLabelText("Monto")).toHaveValue("420.000")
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
