import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import { type ReactNode, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { CategoryIcon } from "@/components/category-icon"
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
import { EXPENSE_FORM, EXPENSE_NAME_MAX_LENGTH } from "@/features/recurring-expenses/constants"
import { expenseSchema, type ExpenseValues } from "@/features/recurring-expenses/schemas/expense-schema"
import { ApiError } from "@/lib/api-client"
import { FREQUENCIES, FREQUENCY_LABELS } from "@/lib/frequency"

const EMPTY_VALUES: ExpenseValues = {
  name: "",
  category_id: "",
  amount_kind: "fixed",
  amount: "",
  currency: "ARS",
  frequency: "monthly",
  starts_on: "",
  payment_method_id: "",
  is_auto_debit: false,
  already_paid: false,
}

type CategoryOption = { id: string; name: string; icon: string }

type RecurringExpenseFormProps = {
  categories: readonly CategoryOption[]
  methods: readonly MethodOption[]
  // El alta de un medio se abre encima de este diálogo, sin salir de él: así no se pierde lo escrito
  renderAddMethod: RenderAddMethod
  onSubmit: (values: ExpenseValues) => void | Promise<void>
  onCancel: () => void
  initialValues?: Partial<ExpenseValues>
  submitLabel?: string
  // Solo en el alta: si el próximo pago es hoy, permite darlo por hecho
  canMarkPaid?: boolean
  // Solo en la edición
  imageButton?: ReactNode
  history?: ReactNode
}

const FREQUENCY_ITEMS = FREQUENCIES.map((value) => ({ value, label: FREQUENCY_LABELS[value] }))

const CASH = "cash"

const isToday = (day: string) => day === format(new Date(), "yyyy-MM-dd")

function RecurringExpenseForm({
  categories,
  methods,
  renderAddMethod,
  onSubmit,
  onCancel,
  initialValues,
  submitLabel = EXPENSE_FORM.submitNew,
  canMarkPaid = false,
  imageButton,
  history,
}: RecurringExpenseFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(expenseSchema), defaultValues: { ...EMPTY_VALUES, ...initialValues } })
  const [amountKind, amount, currency, frequency, startsOn, categoryId, methodId, autoDebit, alreadyPaid] = useWatch({
    control,
    name: ["amount_kind", "amount", "currency", "frequency", "starts_on", "category_id", "payment_method_id", "is_auto_debit", "already_paid"],
  })
  const [adding, setAdding] = useState(false)
  const method = methods.find((candidate) => candidate.id === methodId)
  const canAutoDebit = method !== undefined && method.kind !== CASH

  const categoryItems = categories.map((category) => ({ value: category.id, label: category.name }))

  async function submit(values: ExpenseValues) {
    try {
      await onSubmit(values)
    } catch (error) {
      setError("root", {
        message: error instanceof ApiError && error.status === 422 ? EXPENSE_FORM.failed : EXPENSE_FORM.unexpected,
      })
    }
  }

  return (
    <>
      <form noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(submit)}>
        <Field>
          <FieldLabel htmlFor="expense-name">{EXPENSE_FORM.name}</FieldLabel>
          <div className="flex items-center gap-3">
            {imageButton}
            <Input
              id="expense-name"
              autoComplete="off"
              maxLength={EXPENSE_NAME_MAX_LENGTH}
              placeholder={EXPENSE_FORM.namePlaceholder}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "expense-name-error" : undefined}
              {...register("name")}
            />
          </div>
          <FieldError id="expense-name-error" errors={[errors.name]} />
        </Field>

        <div className="@container">
          <div className="grid items-start gap-5 @md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="expense-category">{EXPENSE_FORM.category}</FieldLabel>
              <Select
                items={categoryItems}
                value={categoryId === "" ? null : categoryId}
                onValueChange={(next) => {
                  if (next) setValue("category_id", next, { shouldValidate: true })
                }}
              >
                <SelectTrigger
                  id="expense-category"
                  aria-invalid={errors.category_id ? true : undefined}
                  aria-describedby={errors.category_id ? "expense-category-error" : undefined}
                >
                  <SelectValue placeholder={EXPENSE_FORM.categoryPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      <CategoryIcon name={category.icon} className="size-4 text-muted-foreground" />
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError id="expense-category-error" errors={[errors.category_id]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="expense-frequency">{EXPENSE_FORM.frequency}</FieldLabel>
              <Select
                items={FREQUENCY_ITEMS}
                value={frequency}
                onValueChange={(next) => {
                  const chosen = FREQUENCIES.find((option) => option === next)
                  if (chosen) setValue("frequency", chosen)
                }}
              >
                <SelectTrigger id="expense-frequency">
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
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto] items-start gap-3">
          <Field>
            <FieldLabel htmlFor="expense-amount">
              {amountKind === "fixed" || alreadyPaid ? EXPENSE_FORM.amount : EXPENSE_FORM.lastAmount}
            </FieldLabel>
            <MoneyInput
              id="expense-amount"
              currency={currency}
              value={amount}
              onValueChange={(next) => setValue("amount", next, { shouldValidate: !!errors.amount })}
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={errors.amount ? "expense-amount-error" : undefined}
            />
            <FieldError id="expense-amount-error" errors={[errors.amount]} />
          </Field>
          <Field className="w-32">
            <FieldLabel htmlFor="expense-currency">{EXPENSE_FORM.currency}</FieldLabel>
            <CurrencySelect id="expense-currency" value={currency} onChange={(next) => setValue("currency", next)} />
          </Field>
        </div>

        <Field orientation="horizontal">
          <Switch
            id="expense-variable-amount"
            checked={amountKind === "variable"}
            onCheckedChange={(next) =>
              setValue("amount_kind", next ? "variable" : "fixed", { shouldValidate: !!errors.amount })
            }
          />
          <FieldLabel htmlFor="expense-variable-amount">{EXPENSE_FORM.variableAmount}</FieldLabel>
        </Field>

        <div className="@container">
          <div className="grid items-start gap-5 @md:grid-cols-2">
            <div className="flex flex-col gap-5">
              <Field>
                <FieldLabel htmlFor="expense-starts-on">{EXPENSE_FORM.startsOn}</FieldLabel>
                <DatePicker
                  id="expense-starts-on"
                  value={startsOn}
                  placeholder={EXPENSE_FORM.startsOnPlaceholder}
                  onChange={(next) => {
                    setValue("starts_on", next, { shouldValidate: true })
                    if (!isToday(next)) setValue("already_paid", false)
                  }}
                  invalid={!!errors.starts_on}
                  describedBy={errors.starts_on ? "expense-starts-on-error" : undefined}
                />
                <FieldError id="expense-starts-on-error" errors={[errors.starts_on]} />
              </Field>
              {canMarkPaid && isToday(startsOn) && (
                <Field orientation="horizontal">
                  <Switch
                    id="expense-already-paid"
                    checked={alreadyPaid}
                    onCheckedChange={(next) => setValue("already_paid", next, { shouldValidate: !!errors.amount })}
                  />
                  <FieldLabel htmlFor="expense-already-paid">{EXPENSE_FORM.alreadyPaid}</FieldLabel>
                </Field>
              )}
            </div>
            <Field>
              <FieldLabel htmlFor="expense-method">{EXPENSE_FORM.paymentMethod}</FieldLabel>
              <PaymentMethodSelect
                id="expense-method"
                methods={methods}
                value={methodId}
                noneLabel={EXPENSE_FORM.noPaymentMethod}
                addLabel={EXPENSE_FORM.addPaymentMethod}
                onAdd={() => setAdding(true)}
                onChange={(next) => {
                  setValue("payment_method_id", next)
                  // El débito automático no existe con efectivo ni sin medio
                  if (methods.find((option) => option.id === next)?.kind === CASH || next === "") setValue("is_auto_debit", false)
                }}
              />
            </Field>
          </div>
        </div>

        {canAutoDebit && (
          <Field orientation="horizontal">
            <Switch
              id="expense-auto-debit"
              checked={autoDebit}
              onCheckedChange={(next) => setValue("is_auto_debit", next)}
            />
            <FieldLabel htmlFor="expense-auto-debit">{EXPENSE_FORM.autoDebit}</FieldLabel>
          </Field>
        )}

        {history}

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
      {renderAddMethod({
        open: adding,
        onOpenChange: setAdding,
        onCreated: (id) => {
          setValue("payment_method_id", id)
          setAdding(false)
        },
      })}
    </>
  )
}

export { RecurringExpenseForm }
export type { CategoryOption }
