import { zodResolver } from "@hookform/resolvers/zod"
import { ChevronDown } from "lucide-react"
import { type ReactNode, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { CurrencySelect } from "@/components/currency-select"
import { DatePicker } from "@/components/date-picker"
import { MoneyInput } from "@/components/money-input"
import { OverlayFooter } from "@/components/overlay"
import { type MethodOption, PaymentMethodSelect, type RenderAddMethod } from "@/components/payment-method-select"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BONUS_KINDS, INCOME_FORM, INCOME_NAME_MAX_LENGTH, IRREGULAR } from "@/features/income/constants"
import { incomeSchema, type IncomeValues } from "@/features/income/schemas/income-schema"
import { ApiError } from "@/lib/api-client"
import { FREQUENCIES, FREQUENCY_LABELS } from "@/lib/frequency"

const EMPTY_VALUES: Omit<IncomeValues, "kind"> = {
  name: "",
  amount_kind: "fixed",
  amount: "",
  currency: "ARS",
  frequency: "monthly",
  starts_on: "",
  deposit_to_id: "",
  has_bonus: false,
}

const FREQUENCY_ITEMS = [
  ...FREQUENCIES.map((value) => ({ value, label: FREQUENCY_LABELS[value] })),
  { value: IRREGULAR, label: "Sin fecha fija" },
] as const

// Una tarjeta de crédito no recibe ingresos
const canReceive = (method: MethodOption) => method.kind !== "credit_card"

type IncomeFormProps = {
  // Tipo de ingreso, ya elegido antes de abrir el formulario
  kind: IncomeValues["kind"]
  methods: readonly MethodOption[]
  // El alta de un medio se abre encima de este diálogo: así no se pierde lo escrito
  renderAddMethod: RenderAddMethod
  onSubmit: (values: IncomeValues) => void | Promise<void>
  onCancel: () => void
  initialValues?: Partial<IncomeValues>
  // Desde el segundo ingreso del mismo tipo el nombre sirve para distinguirlos, así que queda a la vista
  nameVisible?: boolean
  submitLabel?: string
  extraAction?: ReactNode
}

function IncomeForm({
  kind,
  methods,
  renderAddMethod,
  onSubmit,
  onCancel,
  initialValues,
  nameVisible = false,
  submitLabel = INCOME_FORM.submitNew,
  extraAction,
}: IncomeFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(incomeSchema), defaultValues: { ...EMPTY_VALUES, kind, ...initialValues } })
  const [amountKind, amount, currency, frequency, startsOn, depositToId, hasBonus, name] = useWatch({
    control,
    name: ["amount_kind", "amount", "currency", "frequency", "starts_on", "deposit_to_id", "has_bonus", "name"],
  })
  const [adding, setAdding] = useState(false)
  // Lo que ya tiene valores se muestra abierto: no conviene esconder algo que la persona cambió
  const [moreOpen, setMoreOpen] = useState(currency !== "ARS" || depositToId !== "" || (!nameVisible && name !== ""))

  async function submit(values: IncomeValues) {
    try {
      await onSubmit(values)
    } catch (error) {
      setError("root", {
        message: error instanceof ApiError && error.status === 422 ? INCOME_FORM.failed : INCOME_FORM.unexpected,
      })
    }
  }

  const nameField = (
    <Field>
      <FieldLabel htmlFor="income-name">{INCOME_FORM.nameOptional}</FieldLabel>
      <Input
        id="income-name"
        autoComplete="off"
        maxLength={INCOME_NAME_MAX_LENGTH}
        placeholder={INCOME_FORM.namePlaceholder}
        aria-invalid={errors.name ? true : undefined}
        aria-describedby={errors.name ? "income-name-error" : undefined}
        {...register("name")}
      />
      <FieldError id="income-name-error" errors={[errors.name]} />
    </Field>
  )

  return (
    <>
      <form noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(submit)}>
        <Field>
          <FieldLabel id="income-amount-kind">{INCOME_FORM.amountKind}</FieldLabel>
          <Tabs
            value={amountKind}
            onValueChange={(next) => {
              if (next === "fixed" || next === "varies") setValue("amount_kind", next, { shouldValidate: !!errors.amount })
            }}
          >
            <TabsList aria-labelledby="income-amount-kind" className="w-full">
              <TabsTrigger value="fixed">{INCOME_FORM.fixed}</TabsTrigger>
              <TabsTrigger value="varies">{INCOME_FORM.varies}</TabsTrigger>
            </TabsList>
          </Tabs>
        </Field>

        <Field>
          <FieldLabel htmlFor="income-amount">
            {amountKind === "fixed" ? INCOME_FORM.amount : INCOME_FORM.average}
          </FieldLabel>
          <MoneyInput
            id="income-amount"
            currency={currency}
            value={amount}
            onValueChange={(next) => setValue("amount", next, { shouldValidate: !!errors.amount })}
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? "income-amount-error" : undefined}
          />
          {amountKind === "varies" && !errors.amount && (
            <p className="text-sm text-muted-foreground">{INCOME_FORM.variesHelp}</p>
          )}
          <FieldError id="income-amount-error" errors={[errors.amount]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="income-frequency">{INCOME_FORM.frequency}</FieldLabel>
          <Select
            items={FREQUENCY_ITEMS}
            value={frequency}
            onValueChange={(next) => {
              const chosen = FREQUENCY_ITEMS.find((option) => option.value === next)
              if (chosen) setValue("frequency", chosen.value, { shouldValidate: !!errors.starts_on })
            }}
          >
            <SelectTrigger id="income-frequency">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FREQUENCY_ITEMS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {frequency !== IRREGULAR && (
          <Field>
            <FieldLabel htmlFor="income-starts-on">{INCOME_FORM.startsOn}</FieldLabel>
            <DatePicker
              id="income-starts-on"
              value={startsOn}
              placeholder={INCOME_FORM.startsOnPlaceholder}
              onChange={(next) => setValue("starts_on", next, { shouldValidate: true })}
              invalid={!!errors.starts_on}
              describedBy={errors.starts_on ? "income-starts-on-error" : undefined}
            />
            <FieldError id="income-starts-on-error" errors={[errors.starts_on]} />
          </Field>
        )}

        {BONUS_KINDS.includes(kind) && (
          <Field orientation="horizontal">
            <Switch id="income-bonus" checked={hasBonus} onCheckedChange={(next) => setValue("has_bonus", next)} />
            <FieldLabel htmlFor="income-bonus">{INCOME_FORM.bonus}</FieldLabel>
          </Field>
        )}

        {nameVisible && nameField}

        <div className="flex flex-col gap-5">
          <Button
            type="button"
            variant="ghost"
            className="-ml-2 self-start"
            aria-expanded={moreOpen}
            aria-controls="income-more"
            onClick={() => setMoreOpen((open) => !open)}
          >
            {INCOME_FORM.moreOptions}
            <ChevronDown aria-hidden className={moreOpen ? "rotate-180" : undefined} />
          </Button>
          <div id="income-more" className={moreOpen ? "flex flex-col gap-5" : "hidden"}>
            <Field>
              <FieldLabel htmlFor="income-currency">{INCOME_FORM.currency}</FieldLabel>
              <CurrencySelect id="income-currency" value={currency} onChange={(next) => setValue("currency", next)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="income-deposit">{INCOME_FORM.depositTo}</FieldLabel>
              <PaymentMethodSelect
                id="income-deposit"
                methods={methods.filter(canReceive)}
                value={depositToId}
                noneLabel={INCOME_FORM.noDeposit}
                addLabel={INCOME_FORM.addMethod}
                onAdd={() => setAdding(true)}
                onChange={(next) => setValue("deposit_to_id", next)}
              />
            </Field>
            {!nameVisible && nameField}
          </div>
        </div>

        <FieldError errors={[errors.root]} />
        <OverlayFooter>
          <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
            {submitLabel}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={onCancel}>
            {INCOME_FORM.cancel}
          </Button>
          {extraAction}
        </OverlayFooter>
      </form>
      {/* Fuera del `<form>`: un submit del alta subiría por el árbol de React hasta este formulario */}
      {renderAddMethod({
        open: adding,
        onOpenChange: setAdding,
        onCreated: (id) => {
          setValue("deposit_to_id", id)
          setAdding(false)
        },
      })}
    </>
  )
}

export { IncomeForm }
