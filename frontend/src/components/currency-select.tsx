import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CURRENCY_LABELS, type Currency } from "@/lib/money"

const CURRENCIES = [
  { value: "ARS", label: CURRENCY_LABELS.ARS },
  { value: "USD", label: CURRENCY_LABELS.USD },
] as const

type CurrencySelectProps = { id: string; value: Currency; onChange: (currency: Currency) => void }

function CurrencySelect({ id, value, onChange }: CurrencySelectProps) {
  return (
    <Select
      items={CURRENCIES}
      value={value}
      onValueChange={(next) => {
        const chosen = CURRENCIES.find((option) => option.value === next)
        if (chosen) onChange(chosen.value)
      }}
    >
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CURRENCIES.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { CurrencySelect }
