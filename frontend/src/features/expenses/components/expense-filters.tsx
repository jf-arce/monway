import { Search, SlidersHorizontal, X } from "lucide-react"
import { useState } from "react"
import { Overlay, OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DAILY, EXPENSE_FILTERS } from "@/features/expenses/constants"
import { type ExpenseFilter, isFiltering, NO_FILTER } from "@/features/expenses/utils/filter-expenses"
import { useIsCompact } from "@/hooks/use-mobile"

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
  className?: string
}

function MultiSelect({ label, options, value, onChange, all, many, className }: MultiSelectProps) {
  function summary(ids: string[]) {
    if (ids.length === 0) return all
    if (ids.length === 1) return options.find((option) => option.id === ids[0])?.name ?? many(1)
    return many(ids.length)
  }

  return (
    <Select multiple items={options.map(({ id, name }) => ({ value: id, label: name }))} value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={className}>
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
  const isCompact = useIsCompact()
  const [open, setOpen] = useState(false)
  const active = value.kinds.length + value.categories.length + value.methods.length

  const search = (
    <InputGroup className="@2xl:basis-full @4xl:max-w-96 @4xl:flex-1 @4xl:basis-0">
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
  )
  const selects = (className: string) => (
    <>
      {withKind && (
        <MultiSelect
          className={className}
          label={EXPENSE_FILTERS.kindsLabel}
          options={KINDS}
          value={value.kinds}
          onChange={(next) => onChange({ ...value, kinds: next })}
          all={EXPENSE_FILTERS.allKinds}
          many={EXPENSE_FILTERS.manyKinds}
        />
      )}
      <MultiSelect
        className={className}
        label={EXPENSE_FILTERS.categoriesLabel}
        options={categories}
        value={value.categories}
        onChange={(next) => onChange({ ...value, categories: next })}
        all={EXPENSE_FILTERS.allCategories}
        many={EXPENSE_FILTERS.manyCategories}
      />
      <MultiSelect
        className={className}
        label={EXPENSE_FILTERS.methodsLabel}
        options={methods}
        value={value.methods}
        onChange={(next) => onChange({ ...value, methods: next })}
        all={EXPENSE_FILTERS.allMethods}
        many={EXPENSE_FILTERS.manyMethods}
      />
    </>
  )

  const clear = isFiltering(value) && (
    <Button variant="ghost" onClick={() => onChange(NO_FILTER)}>
      <X aria-hidden />
      {EXPENSE_FILTERS.clear}
    </Button>
  )

  // En celular los selectores van en una hoja, para no apilar cuatro controles
  if (isCompact) {
    return (
      <div className="flex flex-wrap gap-2">
        <div className="min-w-0 flex-1">{search}</div>
        <Button variant="outline" onClick={() => setOpen(true)}>
          <SlidersHorizontal aria-hidden />
          {EXPENSE_FILTERS.filters(active)}
        </Button>
        <Overlay open={open} onOpenChange={setOpen} title={EXPENSE_FILTERS.title}>
          <div className="flex flex-col gap-3">{selects("w-full")}</div>
          <OverlayFooter className="mt-5">
            <Button onClick={() => setOpen(false)}>{EXPENSE_FILTERS.done}</Button>
            {clear}
          </OverlayFooter>
        </Overlay>
        {/* También afuera, para limpiar sin abrir la hoja */}
        {clear && <div className="flex basis-full justify-end">{clear}</div>}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 @2xl:flex-row @2xl:flex-wrap @4xl:flex-nowrap">
      {search}
      {selects("@2xl:flex-auto @4xl:w-48 @4xl:flex-none")}
      {clear}
    </div>
  )
}

export { ExpenseFilters }
