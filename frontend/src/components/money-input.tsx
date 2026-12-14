import { cn } from "cn"

import { Input } from "@/components/ui/input"
import { amountToText, parseAmount, SYMBOLS, type Currency } from "@/lib/money"

type MoneyInputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  // Lo que escribió la persona, tal cual: se convierte con `parseAmount` al validar
  value: string
  onValueChange: (value: string) => void
  currency?: Currency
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
        onChange={(event) => onValueChange(event.target.value.replace(/[^\d.,-]/g, ""))}
        onBlur={(event) => {
          // Al salir se ordena lo escrito ("420000" pasa a "420.000"); si no es un importe, se deja para que se vea el error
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
