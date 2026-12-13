import { Ellipsis, type LucideIcon } from "lucide-react"
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox"
import { Button } from "@/components/ui/button"
import { ProviderIcon } from "@/features/payment-methods/components/provider-icon"
import { PAYMENT_METHOD_FORM } from "@/features/payment-methods/constants"
import { type Provider, sectionsOf } from "@/features/payment-methods/utils/provider-options"
import { normalizeText } from "@/lib/normalize-text"

// Mismo borde y estado de foco y error que `Input` y `SelectTrigger`: sin anillo, solo cambia el color del borde
const TRIGGER_CLASS =
  "h-(--input-button-height) w-full justify-start gap-2 border-input bg-transparent px-3 text-base font-normal hover:bg-transparent aria-expanded:bg-transparent focus-visible:border-ring focus-visible:ring-0 aria-invalid:border-destructive aria-invalid:ring-0 md:text-sm dark:border-input dark:bg-input/30 dark:hover:bg-input/50 dark:aria-expanded:bg-input/30 dark:focus-visible:border-ring dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-0"

type Option = { value: string; label: string; aliases?: readonly string[]; logo?: string }
type OptionGroup = { value: string; items: Option[] }

function matches(option: Option, query: string) {
  const text = normalizeText(query.trim())
  return [option.label, ...(option.aliases ?? [])].some((name) => normalizeText(name).includes(text))
}

type ProviderComboboxProps = {
  id: string
  label: string
  options: readonly Provider[]
  // Última opción, aparte de la lista: "Otra" o "Sin banco"
  tail: Option
  tailIcon?: LucideIcon
  placeholder?: string
  // El valor de una opción, el de `tail` o vacío si todavía no eligió
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  describedBy?: string
}

// La persona busca escribiendo; "Otra" va siempre al final y deja escribir el nombre a mano
function ProviderCombobox({
  id,
  label,
  options,
  tail,
  tailIcon: TailIcon = Ellipsis,
  placeholder = PAYMENT_METHOD_FORM.providerPlaceholder,
  value,
  onChange,
  invalid,
  describedBy,
}: ProviderComboboxProps) {
  const groups: OptionGroup[] = [
    ...sectionsOf(options).map((section) => ({ value: section.label, items: section.items })),
    { value: tail.label, items: [tail] },
  ]
  const selected = [...options, tail].find((option) => option.value === value) ?? null

  return (
    <Combobox
      items={groups}
      value={selected}
      filter={matches}
      autoHighlight
      itemToStringLabel={(option: Option) => option.label}
      onValueChange={(option: Option | null) => {
        if (option) onChange(option.value)
      }}
    >
      <ComboboxTrigger
        id={id}
        aria-label={selected ? `${label}: ${selected.label}` : label}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        render={
          <Button
            type="button"
            variant="outline"
            className={TRIGGER_CLASS}
          />
        }
      >
        {selected ? (
          <>
            <ProviderIcon
              provider={selected}
              className="size-6 rounded-md text-xs"
              fallback={selected.value === tail.value ? <TailIcon className="size-4" aria-hidden /> : undefined}
            />
            <span className="flex-1 truncate text-left">{selected.label}</span>
          </>
        ) : (
          <span className="flex-1 text-left text-muted-foreground">{placeholder}</span>
        )}
      </ComboboxTrigger>
      <ComboboxContent className="w-(--anchor-width) min-w-64">
        <ComboboxInput
          placeholder={PAYMENT_METHOD_FORM.providerSearch}
          aria-label={PAYMENT_METHOD_FORM.providerSearch}
          showTrigger={false}
        />
        <ComboboxEmpty>{PAYMENT_METHOD_FORM.providerEmpty}</ComboboxEmpty>
        <ComboboxList>
          {(group: OptionGroup) => (
            <ComboboxGroup key={group.value} items={group.items}>
              {group.items[0] !== tail && <ComboboxLabel>{group.value}</ComboboxLabel>}
              <ComboboxCollection>
                {(option: Option) => (
                  <ComboboxItem key={option.value} value={option}>
                    <ProviderIcon
                      provider={option}
                      className="size-6 rounded-md text-xs"
                      fallback={option.value === tail.value ? <TailIcon className="size-4" aria-hidden /> : undefined}
                    />
                    <span className="flex-1 truncate">{option.label}</span>
                  </ComboboxItem>
                )}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

export { ProviderCombobox }
