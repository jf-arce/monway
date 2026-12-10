// Basado en @reui/phone-input, ajustado: textos en español, búsqueda por código
// y las medidas de design.md. Reinstalarlo pisa estos cambios.
import { GlobeIcon } from "lucide-react"
import * as BasePhoneInput from "react-phone-number-input"
import flags from "react-phone-number-input/flags"
import labels from "react-phone-number-input/locale/es"
import { cn } from "cn"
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
import { Input } from "@/components/ui/input"

const DEFAULT_COUNTRY: BasePhoneInput.Country = "AR"
const COUNTRY_LABEL = "País"
const SEARCH_PLACEHOLDER = "Buscar país o código"
const EMPTY_MESSAGE = "No encontramos ese país"

type PhoneInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "ref"> & {
  value: string
  onChange: (value: string) => void
}

type CountryOption = { value: BasePhoneInput.Country; label: string }

function PhoneInput({ className, value, onChange, ...props }: PhoneInputProps) {
  return (
    <BasePhoneInput.default
      {...props}
      // El botón de país se marca junto con el número cuando hay un error
      className={cn("flex has-aria-invalid:[&>button]:border-destructive dark:has-aria-invalid:[&>button]:border-destructive/50", className)}
      defaultCountry={DEFAULT_COUNTRY}
      addInternationalOption={false}
      labels={labels}
      flagComponent={Flag}
      countrySelectComponent={CountrySelect}
      inputComponent={NumberInput}
      smartCaret={false}
      value={value}
      onChange={(next) => onChange(next ?? "")}
    />
  )
}

function NumberInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return <Input className={cn("rounded-s-none focus:z-1", className)} {...props} />
}

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
}

function matchesCountry({ value, label }: CountryOption, query: string) {
  const code = query.trim().replace(/^\+/, "")
  if (/^\d+$/.test(code)) return BasePhoneInput.getCountryCallingCode(value).startsWith(code)
  return normalize(label).includes(normalize(query.trim()))
}

type CountrySelectProps = {
  disabled?: boolean
  value?: BasePhoneInput.Country
  options: CountryOption[]
  onChange: (country: BasePhoneInput.Country) => void
}

function CountrySelect({ disabled, value, options, onChange }: CountrySelectProps) {
  const selected = options.find((option) => option.value === value) ?? null
  const callingCode = selected && `+${BasePhoneInput.getCountryCallingCode(selected.value)}`

  return (
    <Combobox
      items={options}
      value={selected}
      filter={matchesCountry}
      autoHighlight
      onValueChange={(option: CountryOption | null) => {
        if (option) onChange(option.value)
      }}
    >
      <ComboboxTrigger
        disabled={disabled}
        aria-label={selected ? `${COUNTRY_LABEL}: ${selected.label} ${callingCode}` : COUNTRY_LABEL}
        render={<Button type="button" variant="outline" className="rounded-e-none -me-px px-2.5 tabular-nums focus-visible:z-1 focus-visible:ring-0 dark:focus-visible:border-ring" />}
      >
        {selected && <Flag country={selected.value} countryName={selected.label} />}
        {callingCode}
      </ComboboxTrigger>
      {/* Buscador sin caja, separado de la lista por una línea, como en ReUI */}
      <ComboboxContent className="w-xs *:data-[slot=input-group]:m-0 *:data-[slot=input-group]:mb-1.5 *:data-[slot=input-group]:h-12 *:data-[slot=input-group]:px-1 *:data-[slot=input-group]:rounded-none *:data-[slot=input-group]:border-0 *:data-[slot=input-group]:border-b-2 *:data-[slot=input-group]:border-border! *:data-[slot=input-group]:bg-transparent dark:*:data-[slot=input-group]:bg-transparent">
        <ComboboxInput placeholder={SEARCH_PLACEHOLDER} aria-label={SEARCH_PLACEHOLDER} showTrigger={false} />
        <ComboboxEmpty>{EMPTY_MESSAGE}</ComboboxEmpty>
        <ComboboxList>
          {(option: CountryOption) => (
            <ComboboxItem key={option.value} value={option}>
              <Flag country={option.value} countryName={option.label} />
              <span className="flex-1">{option.label}</span>
              <span className="text-muted-foreground tabular-nums">
                +{BasePhoneInput.getCountryCallingCode(option.value)}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function Flag({ country, countryName }: BasePhoneInput.FlagProps) {
  const CountryFlag = flags[country]

  return (
    <span aria-hidden className="flex h-4 w-6 shrink-0 items-center justify-center overflow-hidden rounded-sm">
      {CountryFlag ? <CountryFlag title={countryName} /> : <GlobeIcon className="size-4 opacity-60" />}
    </span>
  )
}

export { PhoneInput }
