import { Check, ChevronDownIcon, Search } from "lucide-react"
import { useState } from "react"
import { CategoryIcon } from "@/components/category-icon"
import { Overlay } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { PICKER_TRIGGER_CLASS } from "@/config/picker"
import { useIsMobile } from "@/hooks/use-mobile"
import { normalizeText } from "@/lib/normalize-text"

const CATEGORY_PICKER = {
  label: "Categoría",
  title: "Elegí una categoría",
  search: "Buscar categoría",
  empty: "No hay categorías que coincidan",
}

type CategoryOption = { id: string; name: string; icon: string }

const matches = (category: CategoryOption, query: string) =>
  normalizeText(category.name).includes(normalizeText(query.trim()))

type CategoryPickerProps = {
  id: string
  categories: readonly CategoryOption[]
  // Id de la categoría elegida, o vacío si no hay
  value: string
  onChange: (id: string) => void
  invalid?: boolean
  describedBy?: string
}

function TriggerContent({ category }: { category: CategoryOption | undefined }) {
  if (!category) return <span className="flex-1 text-left text-muted-foreground">{CATEGORY_PICKER.title}</span>
  return (
    <>
      <CategoryIcon name={category.icon} className="size-4 text-muted-foreground" />
      <span className="flex-1 truncate text-left">{category.name}</span>
    </>
  )
}

// Hoja con buscador en celular y desplegable con buscador en escritorio
function CategoryPicker(props: CategoryPickerProps) {
  const isMobile = useIsMobile()
  return isMobile ? <CategorySheet {...props} /> : <CategoryCombobox {...props} />
}

function triggerProps({ id, invalid, describedBy }: CategoryPickerProps, selected: CategoryOption | undefined) {
  return {
    id,
    "aria-label": selected ? `${CATEGORY_PICKER.label}: ${selected.name}` : CATEGORY_PICKER.label,
    "aria-invalid": invalid ? true : undefined,
    "aria-describedby": describedBy,
  }
}

function CategoryCombobox(props: CategoryPickerProps) {
  const { categories, value, onChange } = props
  const selected = categories.find((category) => category.id === value)

  return (
    <Combobox
      items={categories}
      value={selected ?? null}
      filter={matches}
      autoHighlight
      itemToStringLabel={(category: CategoryOption) => category.name}
      onValueChange={(category: CategoryOption | null) => {
        if (category) onChange(category.id)
      }}
    >
      <ComboboxTrigger
        {...triggerProps(props, selected)}
        render={<Button type="button" variant="outline" className={PICKER_TRIGGER_CLASS} />}
      >
        <TriggerContent category={selected} />
      </ComboboxTrigger>
      <ComboboxContent className="w-(--anchor-width) min-w-64">
        <ComboboxInput placeholder={CATEGORY_PICKER.search} aria-label={CATEGORY_PICKER.search} showTrigger={false} />
        <ComboboxEmpty>{CATEGORY_PICKER.empty}</ComboboxEmpty>
        <ComboboxList>
          {(category: CategoryOption) => (
            <ComboboxItem key={category.id} value={category}>
              <CategoryIcon name={category.icon} className="size-4 text-muted-foreground" />
              <span className="flex-1 truncate">{category.name}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function CategorySheet(props: CategoryPickerProps) {
  const { categories, value, onChange } = props
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const selected = categories.find((category) => category.id === value)
  const visible = categories.filter((category) => matches(category, query))

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={PICKER_TRIGGER_CLASS}
        aria-haspopup="dialog"
        {...triggerProps(props, selected)}
        onClick={() => {
          setQuery("")
          setOpen(true)
        }}
      >
        <TriggerContent category={selected} />
        <ChevronDownIcon aria-hidden className="size-4 text-muted-foreground" />
      </Button>
      <Overlay open={open} onOpenChange={setOpen} title={CATEGORY_PICKER.title}>
        <div className="flex flex-col gap-3">
          <InputGroup>
            <InputGroupAddon>
              <Search aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label={CATEGORY_PICKER.search}
              placeholder={CATEGORY_PICKER.search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </InputGroup>
          {visible.length === 0 && (
            <p role="status" className="py-4 text-center text-sm text-muted-foreground">
              {CATEGORY_PICKER.empty}
            </p>
          )}
          <ul className="flex flex-col">
            {visible.map((category) => (
              <li key={category.id}>
                <Button
                  type="button"
                  variant="ghost"
                  aria-pressed={category.id === value}
                  className="w-full justify-start gap-3 px-3 font-normal"
                  onClick={() => {
                    onChange(category.id)
                    setOpen(false)
                  }}
                >
                  <CategoryIcon name={category.icon} className="size-5 text-muted-foreground" />
                  <span className="flex-1 truncate text-left">{category.name}</span>
                  {category.id === value && <Check aria-hidden className="size-4" />}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </Overlay>
    </>
  )
}

export { CategoryPicker }
export type { CategoryOption }
