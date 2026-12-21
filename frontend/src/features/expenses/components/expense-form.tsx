import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { type FormEvent, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { type CategoryOption, CategoryPicker } from "@/components/category-picker"
import { CurrencySelect } from "@/components/currency-select"
import { DatePicker } from "@/components/date-picker"
import { MoneyInput } from "@/components/money-input"
import { OverlayFooter } from "@/components/overlay"
import { type MethodOption, PaymentMethodSelect, type RenderAddMethod } from "@/components/payment-method-select"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { fxRatesQuery } from "@/features/expenses/api/expenses"
import {
  CREDIT_CARD,
  EXPENSE_FORM,
  EXPENSE_NOTE_MAX_LENGTH,
  FX_SOURCE_LABELS,
  installmentsLabel,
} from "@/features/expenses/constants"
import { expenseSchema, type ExpenseValues } from "@/features/expenses/schemas/expense-schema"
import { isoDay } from "@/features/expenses/utils/months"
import { rateToText, sourceFor, suggestedRate } from "@/features/expenses/utils/rates"
import { ApiError } from "@/lib/api-client"
import { formatDueDate } from "@/lib/format-due-date"
import { formatAmount, parseAmount } from "@/lib/money"

const FIRST_DAY = new Date(2000, 0, 1)
const ONE_PAYMENT = "1"

type PayerOption = { id: string; name: string }

type ExpenseFormProps = {
  categories: readonly CategoryOption[]
  methods: readonly MethodOption[]
  // Sin esto no se puede agregar un medio desde acá: pasa al editar el gasto de otra persona
  renderAddMethod?: RenderAddMethod
  // Solo en un hogar
  payers?: readonly PayerOption[]
  // El medio es de esta persona: si pagó otra, el gasto va sin medio
  methodPayerId?: string
  initialValues?: Partial<ExpenseValues>
  // El pago de un gasto que se repite ya sabe su categoría y su nota, y siempre es habitual
  isRecurringPayment?: boolean
  // Editar un pago así deja cambiar todo menos eso
  canBeOneOff?: boolean
  submitLabel?: string
  onSubmit: (values: ExpenseValues) => Promise<void>
  onCancel: () => void
}

function submitError(error: unknown) {
  if (error instanceof ApiError && error.status === 422) return EXPENSE_FORM.failed
  if (error instanceof ApiError && error.status === 409) return EXPENSE_FORM.alreadyPaid
  if (error instanceof ApiError && error.status === 403) return EXPENSE_FORM.forbidden
  return EXPENSE_FORM.unexpected
}

function ExpenseForm({
  categories,
  methods,
  renderAddMethod,
  payers,
  methodPayerId = "",
  initialValues,
  isRecurringPayment = false,
  canBeOneOff = !isRecurringPayment,
  submitLabel = EXPENSE_FORM.submitNew,
  onSubmit,
  onCancel,
}: ExpenseFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      amount: "",
      currency: "ARS",
      fx_rate: "",
      fx_source: "oficial",
      category_id: "",
      spent_on: isoDay(new Date()),
      payment_method_id: "",
      installments: ONE_PAYMENT,
      paid_by_id: "",
      note: "",
      is_one_off: false,
      ...initialValues,
    },
  })
  const [amount, currency, fxRate, fxSource, categoryId, spentOn, methodId, installments, paidById, isOneOff] = useWatch({
    control,
    name: [
      "amount", "currency", "fx_rate", "fx_source", "category_id", "spent_on", "payment_method_id", "installments", "paid_by_id",
      "is_one_off",
    ],
  })
  // La cotización sale sugerida hasta que la persona la escribe; la de un gasto ya guardado se respeta
  const [ownRate, setOwnRate] = useState(!!initialValues?.fx_rate)
  const [adding, setAdding] = useState(false)

  const inDollars = currency === "USD"
  const method = methods.find((candidate) => candidate.id === methodId)
  const canChooseMethod = !payers || paidById === methodPayerId
  const rates = useQuery({ ...fxRatesQuery(spentOn), enabled: inDollars })
  const suggestion = suggestedRate(rates.data, sourceFor(method?.kind))
  const rateText = ownRate ? fxRate : suggestion ? rateToText(suggestion.sell) : ""

  const cents = parseAmount(amount)
  const rateCents = parseAmount(rateText)
  const count = Number(installments)

  // Cambiar algo de lo que depende la cotización vuelve a sugerirla, salvo que la haya escrito la persona
  function suggestRateAgain() {
    if (fxSource !== "manual") setOwnRate(false)
  }

  function chooseMethod(id: string) {
    setValue("payment_method_id", id)
    if (methods.find((option) => option.id === id)?.kind !== CREDIT_CARD) {
      setValue("installments", ONE_PAYMENT, { shouldValidate: !!errors.installments })
    }
    suggestRateAgain()
  }

  function rateHelp() {
    if (ownRate) return EXPENSE_FORM.fxRateHelp(FX_SOURCE_LABELS[fxSource])
    if (suggestion) return EXPENSE_FORM.fxRateHelp(FX_SOURCE_LABELS[suggestion.source], formatDueDate(suggestion.date))
    return rates.isLoading ? null : EXPENSE_FORM.fxRateMissing
  }

  async function submit(values: ExpenseValues) {
    try {
      await onSubmit(values)
    } catch (error) {
      setError("root", { message: submitError(error) })
    }
  }

  function handleForm(event: FormEvent) {
    if (!ownRate) {
      setValue("fx_rate", rateText)
      setValue("fx_source", suggestion?.source ?? "manual")
    }
    void handleSubmit(submit)(event)
  }

  const describe = (field: keyof ExpenseValues, id: string) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${id}-error` : undefined,
  })

  return (
    <>
      <form noValidate className="flex flex-col gap-4" onSubmit={handleForm}>
        <div className="grid grid-cols-[1fr_auto] items-start gap-3">
          <Field>
            <FieldLabel htmlFor="daily-amount">{EXPENSE_FORM.amount}</FieldLabel>
            <MoneyInput
              id="daily-amount"
              currency={currency}
              value={amount}
              onValueChange={(next) => setValue("amount", next, { shouldValidate: !!errors.amount })}
              {...describe("amount", "daily-amount")}
            />
            <FieldError id="daily-amount-error" errors={[errors.amount]} />
          </Field>
          <Field className="w-32">
            <FieldLabel htmlFor="daily-currency">{EXPENSE_FORM.currency}</FieldLabel>
            <CurrencySelect id="daily-currency" value={currency} onChange={(next) => setValue("currency", next)} />
          </Field>
        </div>

        {inDollars && (
          <Field>
            <FieldLabel htmlFor="daily-rate">{EXPENSE_FORM.fxRate}</FieldLabel>
            <MoneyInput
              id="daily-rate"
              value={rateText}
              onValueChange={(next) => {
                // Al salir del campo también llega el mismo valor ya ordenado: eso no es escribirla
                if (!ownRate && parseAmount(next) === rateCents) return
                setOwnRate(true)
                setValue("fx_rate", next, { shouldValidate: !!errors.fx_rate })
                if (parseAmount(next) !== parseAmount(fxRate)) setValue("fx_source", "manual")
              }}
              onBlur={() => {
                if (ownRate && fxRate === "") {
                  setValue("fx_source", "oficial")
                  setOwnRate(false)
                }
              }}
              aria-invalid={errors.fx_rate ? true : undefined}
              aria-describedby={errors.fx_rate ? "daily-rate-error daily-rate-help" : "daily-rate-help"}
            />
            <FieldDescription id="daily-rate-help" className="tabular-nums">
              {[
                rateHelp(),
                cents !== null && rateCents !== null && EXPENSE_FORM.inPesos(formatAmount(Math.round((cents * rateCents) / 100))),
              ]
                .filter(Boolean)
                .join(" · ")}
            </FieldDescription>
            <FieldError id="daily-rate-error" errors={[errors.fx_rate]} />
          </Field>
        )}

        {!isRecurringPayment && (
          <Field>
            <FieldLabel htmlFor="daily-category">{EXPENSE_FORM.category}</FieldLabel>
            <CategoryPicker
              id="daily-category"
              categories={categories}
              value={categoryId}
              onChange={(next) => setValue("category_id", next, { shouldValidate: true })}
              invalid={!!errors.category_id}
              describedBy={errors.category_id ? "daily-category-error" : undefined}
            />
            <FieldError id="daily-category-error" errors={[errors.category_id]} />
          </Field>
        )}

        {payers && (
          <Field>
            <FieldLabel htmlFor="daily-payer">{EXPENSE_FORM.paidBy}</FieldLabel>
            <Select
              items={payers.map((payer) => ({ value: payer.id, label: payer.name }))}
              value={paidById === "" ? null : paidById}
              onValueChange={(next) => {
                if (!next) return
                setValue("paid_by_id", next)
                if (next !== methodPayerId) chooseMethod("")
              }}
            >
              <SelectTrigger id="daily-payer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {payers.map((payer) => (
                  <SelectItem key={payer.id} value={payer.id}>
                    {payer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        {canChooseMethod && (
          <Field>
            <FieldLabel htmlFor="daily-method">{EXPENSE_FORM.paymentMethod}</FieldLabel>
            <PaymentMethodSelect
              id="daily-method"
              methods={methods}
              value={methodId}
              noneLabel={EXPENSE_FORM.noPaymentMethod}
              addLabel={EXPENSE_FORM.addPaymentMethod}
              onAdd={renderAddMethod && (() => setAdding(true))}
              onChange={chooseMethod}
            />
            {payers && methodId !== "" && <FieldDescription>{EXPENSE_FORM.paymentMethodShared}</FieldDescription>}
          </Field>
        )}

        {method?.kind === CREDIT_CARD && !isRecurringPayment && (
          <Field>
            <FieldLabel htmlFor="daily-installments">{EXPENSE_FORM.installments}</FieldLabel>
            <Input
              id="daily-installments"
              inputMode="numeric"
              autoComplete="off"
              maxLength={2}
              className="tabular-nums"
              value={installments}
              onChange={(event) =>
                setValue("installments", event.target.value.replace(/\D/g, ""), { shouldValidate: !!errors.installments })
              }
              {...describe("installments", "daily-installments")}
            />
            {cents !== null && count > 1 && (
              <FieldDescription className="tabular-nums">
                {installmentsLabel(count, formatAmount(Math.floor(cents / count), currency))}
              </FieldDescription>
            )}
            <FieldError id="daily-installments-error" errors={[errors.installments]} />
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="daily-spent-on">{EXPENSE_FORM.spentOn}</FieldLabel>
          <DatePicker
            id="daily-spent-on"
            value={spentOn}
            min={FIRST_DAY}
            max={new Date()}
            onChange={(next) => {
              setValue("spent_on", next)
              suggestRateAgain()
            }}
          />
        </Field>

        {!isRecurringPayment && (
          <Field>
            <FieldLabel htmlFor="daily-note">{EXPENSE_FORM.note}</FieldLabel>
            <Input
              id="daily-note"
              autoComplete="off"
              maxLength={EXPENSE_NOTE_MAX_LENGTH}
              placeholder={EXPENSE_FORM.notePlaceholder}
              {...describe("note", "daily-note")}
              {...register("note")}
            />
            <FieldError id="daily-note-error" errors={[errors.note]} />
          </Field>
        )}

        {canBeOneOff && (
          <Field orientation="horizontal">
            <Switch
              id="daily-one-off"
              checked={isOneOff}
              onCheckedChange={(next) => setValue("is_one_off", next)}
              aria-describedby="daily-one-off-help"
            />
            <FieldContent>
              <FieldLabel htmlFor="daily-one-off">{EXPENSE_FORM.oneOff}</FieldLabel>
              <FieldDescription id="daily-one-off-help">{EXPENSE_FORM.oneOffHelp}</FieldDescription>
            </FieldContent>
          </Field>
        )}

        <FieldError errors={[errors.root]} />
        <OverlayFooter>
          <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
            {submitLabel}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={onCancel}>
            {EXPENSE_FORM.cancel}
          </Button>
        </OverlayFooter>
      </form>
      {/* Fuera del `<form>`: un submit del alta subiría por el árbol de React hasta este formulario */}
      {renderAddMethod?.({
        open: adding,
        onOpenChange: setAdding,
        onCreated: (id) => {
          chooseMethod(id)
          setAdding(false)
        },
      })}
    </>
  )
}

export { ExpenseForm }
export type { PayerOption }
