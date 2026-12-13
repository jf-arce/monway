import { Ellipsis } from "lucide-react"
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
import { OTHER_PROVIDER } from "@/features/payment-methods/providers"
import { type Provider, sectionsOf } from "@/features/payment-methods/utils/provider-options"
import { normalizeText } from "@/lib/normalize-text"

type Option = { value: string; label: string; aliases?: readonly string[]; logo?: string }
type OptionGroup = { value: string; items: Option[] }

const OTHER: Option = { value: OTHER_PROVIDER, label: PAYMENT_METHOD_FORM.otherProvider }

function matches(option: Option, query: string) {
  const text = normalizeText(query.trim())
  return [option.label, ...(option.aliases ?? [])].some((name) => normalizeText(name).includes(text))
}

type ProviderComboboxProps = {
  id: string
  label: string
  options: readonly Provider[]
  // El valor de una opción, `other` o vacío si todavía no eligió
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  describedBy?: string
}

// La persona busca escribiendo; "Otra" va siempre al final y deja escribir el nombre a mano
function ProviderCombobox({ id, label, options, value, onChange, invalid, describedBy }: ProviderComboboxProps) {
  const groups: OptionGroup[] = [
    ...sectionsOf(options).map((section) => ({ value: section.label, items: section.items })),
    { value: PAYMENT_METHOD_FORM.otherProvider, items: [OTHER] },
  ]
  const selected = [...options, OTHER].find((option) => option.value === value) ?? null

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
            className="h-(--input-button-height) w-full justify-start gap-2 px-3 font-normal aria-invalid:border-destructive"
          />
        }
      >
        {selected ? (
          <>
            <ProviderIcon
              provider={selected}
              className="size-6 rounded-md text-xs"
              fallback={selected.value === OTHER_PROVIDER ? <Ellipsis className="size-4" aria-hidden /> : undefined}
            />
            <span className="flex-1 truncate text-left">{selected.label}</span>
          </>
        ) : (
          <span className="flex-1 text-left text-muted-foreground">{PAYMENT_METHOD_FORM.providerPlaceholder}</span>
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
              <ComboboxLabel>{group.value}</ComboboxLabel>
              <ComboboxCollection>
                {(option: Option) => (
                  <ComboboxItem key={option.value} value={option}>
                    <ProviderIcon
                      provider={option}
                      className="size-6 rounded-md text-xs"
                      fallback={option.value === OTHER_PROVIDER ? <Ellipsis className="size-4" aria-hidden /> : undefined}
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
