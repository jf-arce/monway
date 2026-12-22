import { CurrencyFlag } from "@/components/currency-flag"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CURRENCY_LABELS, type Currency } from "@/lib/money"

const label = (currency: Currency) => (
  <span className="flex items-center gap-2">
    <CurrencyFlag currency={currency} />
    {CURRENCY_LABELS[currency]}
  </span>
)

const CURRENCIES = [
  { value: "ARS", label: label("ARS") },
  { value: "USD", label: label("USD") },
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
