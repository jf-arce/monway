import { Search } from "lucide-react"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DAILY, EXPENSE_FILTERS } from "@/features/expenses/constants"
import type { ExpenseFilter } from "@/features/expenses/utils/filter-expenses"

type Option = { id: string; name: string }

const KINDS: readonly Option[] = [
  { id: "daily", name: DAILY.daily },
  { id: "recurring", name: DAILY.recurring },
]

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
      <SelectTrigger aria-label={label} className="@2xl:flex-1 @4xl:w-48 @4xl:flex-none">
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
  withKind?: boolean
}

function ExpenseFilters({ categories, methods, value, onChange, withKind = false }: ExpenseFiltersProps) {
  return (
    <div className="flex flex-col gap-2 @2xl:flex-row @2xl:flex-wrap @4xl:flex-nowrap">
      <InputGroup className="@2xl:basis-full @4xl:flex-1 @4xl:basis-0">
        <InputGroupAddon>
          <Search aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label={EXPENSE_FILTERS.searchLabel}
          placeholder={EXPENSE_FILTERS.searchPlaceholder}
          value={value.query}
          onChange={(event) => onChange({ ...value, query: event.target.value })}
        />
      </InputGroup>
      {withKind && (
        <MultiSelect
          label={EXPENSE_FILTERS.kindsLabel}
          options={KINDS}
          value={value.kinds}
          onChange={(next) => onChange({ ...value, kinds: next })}
          all={EXPENSE_FILTERS.allKinds}
          many={EXPENSE_FILTERS.manyKinds}
        />
      )}
      <MultiSelect
        label={EXPENSE_FILTERS.categoriesLabel}
        options={categories}
        value={value.categories}
        onChange={(next) => onChange({ ...value, categories: next })}
        all={EXPENSE_FILTERS.allCategories}
        many={EXPENSE_FILTERS.manyCategories}
      />
      <MultiSelect
        label={EXPENSE_FILTERS.methodsLabel}
        options={methods}
        value={value.methods}
        onChange={(next) => onChange({ ...value, methods: next })}
        all={EXPENSE_FILTERS.allMethods}
        many={EXPENSE_FILTERS.manyMethods}
      />
    </div>
  )
}

export { ExpenseFilters }
