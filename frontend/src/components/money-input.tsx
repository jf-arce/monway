import { cn } from "cn"

import { Input } from "@/components/ui/input"
import { amountToText, formatTyping, parseAmount, SYMBOLS, type Currency } from "@/lib/money"

type MoneyInputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  // Lo escrito, ya con los puntos de miles: se convierte con `parseAmount` al validar
  value: string
  onValueChange: (value: string) => void
  currency?: Currency
}

// Dónde queda el cursor después de acomodar los puntos: detrás de los mismos dígitos que antes
function caretAfter(formatted: string, typed: string, caret: number) {
  if (caret >= typed.length) return formatted.length
  let remaining = typed.slice(0, caret).replace(/[^\d,]/g, "").length
  let position = 0
  while (remaining > 0 && position < formatted.length) {
    if (/[\d,]/.test(formatted.charAt(position))) remaining -= 1
    position += 1
  }
  return position
}

function MoneyInput({ value, onValueChange, currency = "ARS", className, onBlur, ...props }: MoneyInputProps) {
  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-muted-foreground md:text-sm"
      >
        {SYMBOLS[currency]}
      </span>
      <Input
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={value}
        className={cn("tabular-nums", currency === "USD" ? "pl-12" : "pl-7", className)}
        onChange={(event) => {
          const input = event.target
          const typed = input.value
          const inputType = event.nativeEvent instanceof InputEvent ? event.nativeEvent.inputType : ""
          const next = formatTyping(typed.replace(/[^\d.,-]/g, ""), value, inputType)
          if (next !== typed) {
            const position = caretAfter(next, typed, input.selectionStart ?? typed.length)
            input.value = next
            input.setSelectionRange(position, position)
          }
          onValueChange(next)
        }}
        onBlur={(event) => {
          // Al salir se completa lo escrito ("420,5" pasa a "420,50"); si no es un importe, se deja para que se vea el error
          const cents = parseAmount(value)
          if (cents !== null) onValueChange(amountToText(cents))
          onBlur?.(event)
        }}
        {...props}
      />
    </div>
  )
}

export { MoneyInput }
