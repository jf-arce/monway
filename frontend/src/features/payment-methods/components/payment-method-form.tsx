import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProviderCombobox } from "@/features/payment-methods/components/provider-combobox"
import { DaySelect } from "@/features/payment-methods/components/day-select"
import {
  CREATABLE_KINDS,
  KIND_LABELS,
  LAST4_LENGTH,
  PAYMENT_METHOD_FORM,
  PAYMENT_METHOD_NAME_MAX_LENGTH,
} from "@/features/payment-methods/constants"
import { OTHER_PROVIDER } from "@/features/payment-methods/providers"
import { optionsFor } from "@/features/payment-methods/utils/provider-options"
import { paymentMethodSchema, type PaymentMethodValues } from "@/features/payment-methods/schemas/payment-method-schema"
import { ApiError } from "@/lib/api-client"

const EMPTY_VALUES: PaymentMethodValues = { kind: "account", provider: "", name: "", last4: "", closing_day: "", due_day: "" }

type PaymentMethodFormProps = {
  onSubmit: (values: PaymentMethodValues) => void | Promise<void>
  onCancel: () => void
  initialValues?: PaymentMethodValues
  // El tipo no cambia después del alta: al editar no se ofrece elegirlo
  canChooseKind?: boolean
  submitLabel?: string
  // Acción propia de la edición, por ejemplo Eliminar
  extraAction?: React.ReactNode
}

function PaymentMethodForm({
  onSubmit,
  onCancel,
  initialValues = EMPTY_VALUES,
  canChooseKind = false,
  submitLabel = PAYMENT_METHOD_FORM.submitNew,
  extraAction,
}: PaymentMethodFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(paymentMethodSchema), defaultValues: initialValues })
  const [kind, provider, closingDay, dueDay] = useWatch({ control, name: ["kind", "provider", "closing_day", "due_day"] })
  const choosesProvider = kind === "wallet" || kind === "credit_card"
  const showsName = !choosesProvider || provider === OTHER_PROVIDER

  async function submit(values: PaymentMethodValues) {
    try {
      await onSubmit(values)
    } catch (error) {
      setError("root", {
        message: error instanceof ApiError && error.status === 422 ? PAYMENT_METHOD_FORM.failed : PAYMENT_METHOD_FORM.unexpected,
      })
    }
  }

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(submit)}>
      {canChooseKind && (
        <Tabs
          value={kind}
          onValueChange={(next) => {
            const chosen = CREATABLE_KINDS.find((candidate) => candidate === next)
            if (chosen) {
              setValue("kind", chosen)
              setValue("provider", "")
            }
          }}
        >
          <TabsList aria-label={PAYMENT_METHOD_FORM.kind} className="w-full">
            {CREATABLE_KINDS.map((option) => (
              <TabsTrigger key={option} value={option}>
                {KIND_LABELS[option].tab}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      {choosesProvider && (
        <Field>
          <FieldLabel htmlFor="payment-method-provider">{PAYMENT_METHOD_FORM.provider[kind]}</FieldLabel>
          <ProviderCombobox
            id="payment-method-provider"
            label={PAYMENT_METHOD_FORM.provider[kind]}
            options={optionsFor(kind)}
            value={provider}
            onChange={(next) => setValue("provider", next, { shouldValidate: true })}
            invalid={!!errors.provider}
            describedBy={errors.provider ? "payment-method-provider-error" : undefined}
          />
          <FieldError id="payment-method-provider-error" errors={[errors.provider]} />
        </Field>
      )}
      {showsName && (
      <Field>
        <FieldLabel htmlFor="payment-method-name">{PAYMENT_METHOD_FORM.name}</FieldLabel>
        <Input
          id="payment-method-name"
          autoComplete="off"
          maxLength={PAYMENT_METHOD_NAME_MAX_LENGTH}
          placeholder={PAYMENT_METHOD_FORM.namePlaceholder[kind]}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "payment-method-name-error" : kind === "account" ? "payment-method-help" : undefined}
          {...register("name")}
        />
        {kind === "account" && !errors.name && (
          <FieldDescription id="payment-method-help">{PAYMENT_METHOD_FORM.accountHelp}</FieldDescription>
        )}
        <FieldError id="payment-method-name-error" errors={[errors.name]} />
      </Field>
      )}
      <Field>
        <FieldLabel htmlFor="payment-method-last4">{PAYMENT_METHOD_FORM.last4}</FieldLabel>
        <Input
          id="payment-method-last4"
          inputMode="numeric"
          autoComplete="off"
          maxLength={LAST4_LENGTH}
          aria-invalid={errors.last4 ? true : undefined}
          aria-describedby={errors.last4 ? "payment-method-last4-error" : undefined}
          {...register("last4", {
            // Solo dígitos: una letra no tiene sentido acá y recién avisaría al enviar
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
              event.target.value = event.target.value.replace(/\D/g, "")
            },
          })}
        />
        <FieldError id="payment-method-last4-error" errors={[errors.last4]} />
      </Field>
      {kind === "credit_card" && (
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="payment-method-closing-day">{PAYMENT_METHOD_FORM.closingDay}</FieldLabel>
            <DaySelect
              id="payment-method-closing-day"
              value={closingDay}
              onChange={(day) => setValue("closing_day", day, { shouldValidate: true })}
              invalid={!!errors.closing_day}
              describedBy={errors.closing_day ? "payment-method-closing-day-error" : undefined}
            />
            <FieldError id="payment-method-closing-day-error" errors={[errors.closing_day]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="payment-method-due-day">{PAYMENT_METHOD_FORM.dueDay}</FieldLabel>
            <DaySelect
              id="payment-method-due-day"
              value={dueDay}
              onChange={(day) => setValue("due_day", day, { shouldValidate: true })}
              invalid={!!errors.due_day}
              describedBy={errors.due_day ? "payment-method-due-day-error" : undefined}
            />
            <FieldError id="payment-method-due-day-error" errors={[errors.due_day]} />
          </Field>
        </div>
      )}
      <FieldError errors={[errors.root]} />
      <OverlayFooter>
        <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
          {submitLabel}
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={onCancel}>
          {PAYMENT_METHOD_FORM.cancel}
        </Button>
        {extraAction}
      </OverlayFooter>
    </form>
  )
}

export { PaymentMethodForm }
