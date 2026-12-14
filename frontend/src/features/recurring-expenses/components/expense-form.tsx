import { zodResolver } from "@hookform/resolvers/zod"
import { type ReactNode, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { CategoryIcon } from "@/components/category-icon"
import { DatePicker } from "@/components/date-picker"
import { MoneyInput } from "@/components/money-input"
import { OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CURRENCY_LABELS,
  EXPENSE_FORM,
  EXPENSE_NAME_MAX_LENGTH,
  FREQUENCIES,
  FREQUENCY_LABELS,
} from "@/features/recurring-expenses/constants"
import { expenseSchema, type ExpenseValues } from "@/features/recurring-expenses/schemas/expense-schema"
import { ApiError } from "@/lib/api-client"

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
}

// Alcanza con estos datos de un medio: la lista llega de afuera porque una feature no importa de otra
type MethodOption = { id: string; name: string; kind: string }
type CategoryOption = { id: string; name: string; icon: string }

type AddMethodSlot = {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Al guardar el medio nuevo queda elegido en el gasto
  onCreated: (id: string) => void
}

type ExpenseFormProps = {
  categories: readonly CategoryOption[]
  methods: readonly MethodOption[]
  // El alta de un medio se abre encima de este diálogo, sin salir de él: así no se pierde lo escrito
  renderAddMethod: (slot: AddMethodSlot) => ReactNode
  onSubmit: (values: ExpenseValues) => void | Promise<void>
  onCancel: () => void
  initialValues?: Partial<ExpenseValues>
  submitLabel?: string
  extraAction?: ReactNode
}

const CURRENCIES = [
  { value: "ARS", label: CURRENCY_LABELS.ARS },
  { value: "USD", label: CURRENCY_LABELS.USD },
] as const

const FREQUENCY_ITEMS = FREQUENCIES.map((value) => ({ value, label: FREQUENCY_LABELS[value] }))

const ADD_METHOD = "__add__"
const CASH = "cash"

function ExpenseForm({
  categories,
  methods,
  renderAddMethod,
  onSubmit,
  onCancel,
  initialValues,
  submitLabel = EXPENSE_FORM.submitNew,
  extraAction,
}: ExpenseFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(expenseSchema), defaultValues: { ...EMPTY_VALUES, ...initialValues } })
  const [amountKind, amount, currency, frequency, startsOn, categoryId, methodId, autoDebit] = useWatch({
    control,
    name: ["amount_kind", "amount", "currency", "frequency", "starts_on", "category_id", "payment_method_id", "is_auto_debit"],
  })
  const [adding, setAdding] = useState(false)
  const method = methods.find((candidate) => candidate.id === methodId)
  const canAutoDebit = method !== undefined && method.kind !== CASH

  const categoryItems = categories.map((category) => ({ value: category.id, label: category.name }))
  const methodItems = [
    { value: "", label: EXPENSE_FORM.noPaymentMethod },
    ...methods.map((option) => ({ value: option.id, label: option.name })),
    { value: ADD_METHOD, label: EXPENSE_FORM.addPaymentMethod },
  ]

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
          <Input
            id="expense-name"
            autoComplete="off"
            maxLength={EXPENSE_NAME_MAX_LENGTH}
            placeholder={EXPENSE_FORM.namePlaceholder}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "expense-name-error" : undefined}
            {...register("name")}
          />
          <FieldError id="expense-name-error" errors={[errors.name]} />
        </Field>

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
          <FieldLabel id="expense-amount-kind">{EXPENSE_FORM.amountKind}</FieldLabel>
          <Tabs
            value={amountKind}
            onValueChange={(next) => {
              if (next === "fixed" || next === "variable") setValue("amount_kind", next, { shouldValidate: !!errors.amount })
            }}
          >
            <TabsList aria-labelledby="expense-amount-kind" className="w-full">
              <TabsTrigger value="fixed">{EXPENSE_FORM.fixed}</TabsTrigger>
              <TabsTrigger value="variable">{EXPENSE_FORM.variable}</TabsTrigger>
            </TabsList>
          </Tabs>
        </Field>

        {amountKind === "fixed" ? (
          <div className="grid grid-cols-[1fr_auto] items-start gap-3">
            <Field>
              <FieldLabel htmlFor="expense-amount">{EXPENSE_FORM.amount}</FieldLabel>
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
              <Select
                items={CURRENCIES}
                value={currency}
                onValueChange={(next) => {
                  const chosen = CURRENCIES.find((option) => option.value === next)
                  if (chosen) setValue("currency", chosen.value)
                }}
              >
                <SelectTrigger id="expense-currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        ) : (
          <p className="-mt-2 text-sm text-muted-foreground">{EXPENSE_FORM.variableHelp}</p>
        )}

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

        <Field>
          <FieldLabel htmlFor="expense-starts-on">{EXPENSE_FORM.startsOn}</FieldLabel>
          <DatePicker
            id="expense-starts-on"
            value={startsOn}
            placeholder={EXPENSE_FORM.startsOnPlaceholder}
            onChange={(next) => setValue("starts_on", next, { shouldValidate: true })}
            invalid={!!errors.starts_on}
            describedBy={errors.starts_on ? "expense-starts-on-error" : undefined}
          />
          <FieldError id="expense-starts-on-error" errors={[errors.starts_on]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="expense-method">{EXPENSE_FORM.paymentMethod}</FieldLabel>
          <Select
            items={methodItems}
            value={methodId}
            onValueChange={(next) => {
              if (next === null) return
              if (next === ADD_METHOD) {
                setAdding(true)
                return
              }
              setValue("payment_method_id", next)
              // El débito automático no existe con efectivo ni sin medio
              if (methods.find((option) => option.id === next)?.kind === CASH || next === "") setValue("is_auto_debit", false)
            }}
          >
            <SelectTrigger id="expense-method">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {methodItems.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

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

        <FieldError errors={[errors.root]} />
        <OverlayFooter>
          <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
            {submitLabel}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={onCancel}>
            {EXPENSE_FORM.cancel}
          </Button>
          {extraAction}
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

export { ExpenseForm }
export type { AddMethodSlot, CategoryOption, MethodOption }
