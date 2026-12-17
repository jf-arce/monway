import { Search } from "lucide-react"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CREATABLE_KINDS, KIND_LABELS, PAYMENT_METHODS } from "@/features/payment-methods/constants"
import type { FilterableKind, MethodFilter } from "@/features/payment-methods/utils/filter-methods"

type MethodFiltersProps = {
  value: MethodFilter
  onChange: (value: MethodFilter) => void
}

const KIND_ITEMS = CREATABLE_KINDS.map((kind) => ({ value: kind, label: KIND_LABELS[kind].one }))

function kindsSummary(kinds: FilterableKind[]) {
  const [first] = kinds
  if (!first) return PAYMENT_METHODS.allKinds
  if (kinds.length === 1) return KIND_LABELS[first].one
  return PAYMENT_METHODS.manyKinds(kinds.length)
}

function MethodFilters({ value, onChange }: MethodFiltersProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <InputGroup className="sm:w-64">
        <InputGroupAddon>
          <Search aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label={PAYMENT_METHODS.searchLabel}
          placeholder={PAYMENT_METHODS.searchPlaceholder}
          value={value.query}
          onChange={(event) => onChange({ ...value, query: event.target.value })}
        />
      </InputGroup>
      <Select multiple items={KIND_ITEMS} value={value.kinds} onValueChange={(kinds) => onChange({ ...value, kinds })}>
        <SelectTrigger aria-label={PAYMENT_METHODS.kindsLabel} className="sm:w-64">
          <SelectValue>{kindsSummary}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {KIND_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export { MethodFilters }
