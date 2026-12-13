import type { ReactNode } from "react"
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "cn"

type Option<Value extends string> = {
  value: Value
  title: string
  description?: string
  // Por ejemplo, el avatar de una persona
  media?: ReactNode
}

type RoleOptionsProps<Value extends string> = {
  label: string
  value: Value | undefined
  onChange: (value: Value) => void
  options: readonly Option<Value>[]
}

// Tarjetas de opción: sirven para elegir un rol y para elegir a una persona
function RoleOptions<Value extends string>({ label, value, onChange, options }: RoleOptionsProps<Value>) {
  return (
    <RadioGroup
      aria-label={label}
      value={value ?? ""}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate.value === next)
        if (option) onChange(option.value)
      }}
    >
      {options.map((option) => (
        <FieldLabel
          key={option.value}
          className="cursor-pointer has-data-checked:border-primary dark:has-data-checked:border-primary *:data-[slot=field]:p-3.5"
        >
          <Field
            orientation="horizontal"
            // Con avatar se centra todo; sin él, el radio va a la altura del título
            className={cn(option.media && "has-[>[data-slot=field-content]]:items-center")}
          >
            <RadioGroupItem value={option.value} />
            {option.media}
            <FieldContent className="min-w-0">
              <FieldTitle className="max-w-full">
                <span className="truncate">{option.title}</span>
              </FieldTitle>
              {option.description && <FieldDescription>{option.description}</FieldDescription>}
            </FieldContent>
          </Field>
        </FieldLabel>
      ))}
    </RadioGroup>
  )
}

export { RoleOptions }
export type { Option as RoleOption }
