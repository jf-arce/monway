import { useState } from "react"
import { PhoneInput } from "@/components/reui/phone-input"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { fieldErrorProps } from "@/features/auth/utils/field-error-props"

const LABEL = "Teléfono (opcional)"

type PhoneFieldProps = {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  inputRef: (input: HTMLInputElement | null) => void
  error?: { message?: string }
}

function PhoneField({ id, inputRef, error, onBlur, ...props }: PhoneFieldProps) {
  // Después de un envío el formulario valida en cada tecla. Como este campo puede estar
  // vacío y sin error, el aviso nuevo se guarda hasta que la persona termine de escribir.
  const [holdError, setHoldError] = useState(false)
  const shownError = holdError ? undefined : error

  return (
    // PhoneInput no expone el ref del número, que hace falta para enfocarlo si hay un error
    <Field ref={(node: HTMLDivElement | null) => inputRef(node?.querySelector("input") ?? null)}>
      <FieldLabel htmlFor={id}>{LABEL}</FieldLabel>
      <PhoneInput
        id={id}
        autoComplete="tel"
        {...props}
        {...fieldErrorProps(id, shownError)}
        onFocus={() => setHoldError(!error)}
        onBlur={() => {
          setHoldError(false)
          onBlur()
        }}
        // Con Enter se envía sin salir del campo, y ahí sí hay que avisar
        onKeyDown={(event) => {
          if (event.key === "Enter") setHoldError(false)
        }}
      />
      <FieldError id={`${id}-error`} errors={[shownError]} />
    </Field>
  )
}

export { PhoneField }
