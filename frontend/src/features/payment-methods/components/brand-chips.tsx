import { Radio } from "@base-ui/react/radio"
import { Check } from "lucide-react"
import { RadioGroup } from "@/components/ui/radio-group"
import { ProviderIcon } from "@/features/payment-methods/components/provider-icon"
import { PAYMENT_METHOD_FORM } from "@/features/payment-methods/constants"
import { ProviderCombobox } from "@/features/payment-methods/components/provider-combobox"
import { FEATURED_CARD_BRANDS, OTHER_PROVIDER } from "@/features/payment-methods/providers"
import type { Provider } from "@/features/payment-methods/utils/provider-options"

type BrandChipsProps = {
  options: readonly Provider[]
  // El valor de una marca, `other` o vacío si todavía no eligió
  value: string
  onChange: (value: string) => void
  "aria-labelledby": string
  invalid?: boolean
  describedBy?: string
}

const CHIP_CLASS =
  "flex min-h-(--input-button-height) cursor-pointer items-center gap-2 rounded-lg border border-input px-3 text-sm outline-none transition-colors select-none hover:bg-muted focus-visible:border-ring data-checked:border-primary data-checked:bg-primary/10 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50"

// Las marcas más usadas van como botones y el resto se busca en una lista detrás de "Otra".
// La elegida lleva una tilde, así no depende solo del color
function BrandChips({ options, value, onChange, invalid, describedBy, "aria-labelledby": labelledBy }: BrandChipsProps) {
  const featured = options.filter((option) => FEATURED_CARD_BRANDS.some((brand) => brand === option.value))
  const rest = options.filter((option) => !featured.includes(option))
  const chips = [...featured, { value: OTHER_PROVIDER, label: PAYMENT_METHOD_FORM.otherProvider }]
  // Una marca de la lista de "Otra" deja marcado el botón "Otra"
  const checked = value === "" || featured.some((option) => option.value === value) ? value : OTHER_PROVIDER

  return (
    <div className="flex flex-col gap-3">
      <RadioGroup
        value={checked}
        onValueChange={(next) => {
          const chip = chips.find((candidate) => candidate.value === next)
          if (chip) onChange(chip.value)
        }}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className="flex w-full flex-wrap gap-2"
      >
        {chips.map((chip) => (
          <Radio.Root
            key={chip.value}
            value={chip.value}
            aria-invalid={invalid ? true : undefined}
            className={CHIP_CLASS}
          >
            {"logo" in chip && <ProviderIcon provider={chip} className="size-6 rounded-md text-xs" />}
            {chip.label}
            <Radio.Indicator keepMounted={false} className="flex">
              <Check className="size-4 text-primary" aria-hidden />
            </Radio.Indicator>
          </Radio.Root>
        ))}
      </RadioGroup>
      {checked === OTHER_PROVIDER && (
        <ProviderCombobox
          id="payment-method-other-brand"
          label={PAYMENT_METHOD_FORM.otherBrand}
          options={rest}
          tail={{ value: OTHER_PROVIDER, label: PAYMENT_METHOD_FORM.noneOfThese }}
          placeholder={PAYMENT_METHOD_FORM.otherBrand}
          value={value === OTHER_PROVIDER ? "" : value}
          onChange={onChange}
        />
      )}
    </div>
  )
}

export { BrandChips }
