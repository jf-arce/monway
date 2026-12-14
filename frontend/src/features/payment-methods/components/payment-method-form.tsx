import { zodResolver } from "@hookform/resolvers/zod"
import { Landmark } from "lucide-react"
import { useRef } from "react"
import { useForm, useWatch } from "react-hook-form"
import { OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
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
import { BANKS, CARD_BRANDS, OTHER_PROVIDER, WALLET_PROVIDERS } from "@/features/payment-methods/providers"
import { optionsFor } from "@/features/payment-methods/utils/provider-options"
import { paymentMethodSchema, type PaymentMethodValues } from "@/features/payment-methods/schemas/payment-method-schema"
import { ApiError } from "@/lib/api-client"

type CreatableKind = (typeof CREATABLE_KINDS)[number]

const EMPTY_VALUES: PaymentMethodValues = { kind: "account", provider: "", bank: "", name: "", last4: "", closing_day: "", due_day: "" }

type PaymentMethodFormProps = {
  onSubmit: (values: PaymentMethodValues) => void | Promise<void>
  onCancel: () => void
  initialValues?: PaymentMethodValues
  // El tipo no cambia después del alta: al editar no se ofrece elegirlo
  canChooseKind?: boolean
  // Tipos que se ofrecen al elegir; por defecto, todos los que se pueden agregar
  kinds?: readonly CreatableKind[]
  submitLabel?: string
}

function suggestedName(kind: PaymentMethodValues["kind"], provider: string, bank: string) {
  if (kind === "wallet") return WALLET_PROVIDERS.find((option) => option.value === provider)?.label ?? ""
  const brand = kind === "credit_card" ? CARD_BRANDS.find((option) => option.value === provider)?.label : undefined
  const bankName = BANKS.find((option) => option.value === bank)?.label
  return [brand, bankName].filter(Boolean).join(" ")
}

function PaymentMethodForm({
  onSubmit,
  onCancel,
  initialValues = EMPTY_VALUES,
  canChooseKind = false,
  kinds = CREATABLE_KINDS,
  submitLabel = PAYMENT_METHOD_FORM.submitNew,
}: PaymentMethodFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(paymentMethodSchema), defaultValues: initialValues })
  const [kind, provider, bank, closingDay, dueDay] = useWatch({
    control,
    name: ["kind", "provider", "bank", "closing_day", "due_day"],
  })
  const choosesBank = kind === "account" || kind === "credit_card"

  // El nombre se sugiere con la marca y el banco, pero solo mientras la persona no lo haya cambiado
  const lastSuggestion = useRef(suggestedName(initialValues.kind, initialValues.provider, initialValues.bank))

  function suggestName(nextKind: PaymentMethodValues["kind"], nextProvider: string, nextBank: string) {
    const next = suggestedName(nextKind, nextProvider, nextBank)
    const current = getValues("name")
    // Sin nada que sugerir se deja lo que hay: quitar el banco no tiene que vaciar el nombre
    if (next !== "" && (current === "" || current === lastSuggestion.current)) {
      setValue("name", next, { shouldValidate: !!errors.name })
      lastSuggestion.current = next
    }
  }

  // Al cambiar de tipo o pasar a "Otra" se descarta el nombre sugerido, pero no uno que la persona escribió
  function dropSuggestion() {
    if (getValues("name") === lastSuggestion.current) setValue("name", "")
    lastSuggestion.current = ""
  }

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
            const chosen = kinds.find((candidate) => candidate === next)
            if (chosen) {
              setValue("kind", chosen)
              setValue("provider", "")
              setValue("bank", "")
              dropSuggestion()
            }
          }}
        >
          <TabsList aria-label={PAYMENT_METHOD_FORM.kind} className="w-full">
            {kinds.map((option) => (
              <TabsTrigger key={option} value={option}>
                {KIND_LABELS[option].tab}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      {canChooseKind && (
        <p id="payment-method-kind-help" className="-mt-2 text-sm text-muted-foreground">
          {PAYMENT_METHOD_FORM.kindHelp[kind]}
        </p>
      )}
      {kind === "wallet" && (
        <Field>
          <FieldLabel htmlFor="payment-method-provider">{PAYMENT_METHOD_FORM.provider.wallet}</FieldLabel>
          <ProviderCombobox
            id="payment-method-provider"
            label={PAYMENT_METHOD_FORM.provider.wallet}
            options={optionsFor("wallet")}
            value={provider}
            tail={{ value: OTHER_PROVIDER, label: PAYMENT_METHOD_FORM.otherProvider }}
            onChange={(next) => {
              setValue("provider", next, { shouldValidate: true })
              if (next === OTHER_PROVIDER) dropSuggestion()
              else suggestName(kind, next, bank)
            }}
            invalid={!!errors.provider}
            describedBy={errors.provider ? "payment-method-provider-error" : undefined}
          />
          <FieldError id="payment-method-provider-error" errors={[errors.provider]} />
        </Field>
      )}
      {choosesBank && (
        <Field>
          <FieldLabel htmlFor="payment-method-bank">{PAYMENT_METHOD_FORM.bank[kind]}</FieldLabel>
          <ProviderCombobox
            id="payment-method-bank"
            label={PAYMENT_METHOD_FORM.bank[kind]}
            options={BANKS}
            tail={{ value: "", label: PAYMENT_METHOD_FORM.noBank }}
            tailIcon={Landmark}
            value={bank}
            onChange={(next) => {
              setValue("bank", next)
              suggestName(kind, provider, next)
            }}
          />
        </Field>
      )}
      {kind === "credit_card" && (
        <Field>
          <FieldLabel htmlFor="payment-method-provider">{PAYMENT_METHOD_FORM.provider.credit_card}</FieldLabel>
          <ProviderCombobox
            id="payment-method-provider"
            label={PAYMENT_METHOD_FORM.provider.credit_card}
            options={optionsFor("credit_card")}
            value={provider}
            tail={{ value: OTHER_PROVIDER, label: PAYMENT_METHOD_FORM.otherProvider }}
            onChange={(next) => {
              setValue("provider", next, { shouldValidate: true })
              suggestName(kind, next, bank)
            }}
            invalid={!!errors.provider}
            describedBy={errors.provider ? "payment-method-provider-error" : undefined}
          />
          <FieldError id="payment-method-provider-error" errors={[errors.provider]} />
        </Field>
      )}
      <Field>
        <FieldLabel htmlFor="payment-method-name">{PAYMENT_METHOD_FORM.name}</FieldLabel>
        <Input
          id="payment-method-name"
          autoComplete="off"
          maxLength={PAYMENT_METHOD_NAME_MAX_LENGTH}
          placeholder={PAYMENT_METHOD_FORM.namePlaceholder[kind]}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "payment-method-name-error" : undefined}
          {...register("name")}
        />
        <FieldError id="payment-method-name-error" errors={[errors.name]} />
      </Field>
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
      </OverlayFooter>
    </form>
  )
}

export { PaymentMethodForm }
