import { Field, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { TAX } from "@/features/income/constants"

type NoIncomeToggleProps = { checked: boolean; onCheckedChange: (checked: boolean) => void; disabled?: boolean }

function NoIncomeToggle({ checked, onCheckedChange, disabled }: NoIncomeToggleProps) {
  return (
    <Field orientation="horizontal">
      <Switch id="no-income" checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
      <FieldLabel htmlFor="no-income">{TAX.noIncome}</FieldLabel>
    </Field>
  )
}

export { NoIncomeToggle }
