import { Search } from "lucide-react"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TRANSACTIONS } from "@/features/expenses/constants"
import type { ExpenseFilter } from "@/features/expenses/utils/filter-expenses"

type Option = { id: string; name: string }

type MultiSelectProps = {
  label: string
  options: readonly Option[]
  value: string[]
  onChange: (value: string[]) => void
  all: string
  many: (count: number) => string
}

function MultiSelect({ label, options, value, onChange, all, many }: MultiSelectProps) {
  function summary(ids: string[]) {
    if (ids.length === 0) return all
    if (ids.length === 1) return options.find((option) => option.id === ids[0])?.name ?? many(1)
    return many(ids.length)
  }

  return (
    <Select multiple items={options.map(({ id, name }) => ({ value: id, label: name }))} value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="@2xl:w-56">
        <SelectValue>{summary}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

type ExpenseFiltersProps = {
  categories: readonly Option[]
  methods: readonly Option[]
  value: ExpenseFilter
  onChange: (value: ExpenseFilter) => void
}

function ExpenseFilters({ categories, methods, value, onChange }: ExpenseFiltersProps) {
  return (
    <div className="flex flex-col gap-2 @2xl:flex-row">
      <InputGroup className="@2xl:flex-1">
        <InputGroupAddon>
          <Search aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label={TRANSACTIONS.searchLabel}
          placeholder={TRANSACTIONS.searchPlaceholder}
          value={value.query}
          onChange={(event) => onChange({ ...value, query: event.target.value })}
        />
      </InputGroup>
      <MultiSelect
        label={TRANSACTIONS.categoriesLabel}
        options={categories}
        value={value.categories}
        onChange={(next) => onChange({ ...value, categories: next })}
        all={TRANSACTIONS.allCategories}
        many={TRANSACTIONS.manyCategories}
      />
      <MultiSelect
        label={TRANSACTIONS.methodsLabel}
        options={methods}
        value={value.methods}
        onChange={(next) => onChange({ ...value, methods: next })}
        all={TRANSACTIONS.allMethods}
        many={TRANSACTIONS.manyMethods}
      />
    </div>
  )
}

export { ExpenseFilters }
