import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import type { z } from "zod"
import { DaySelect } from "@/components/day-select"
import { MoneyInput } from "@/components/money-input"
import { OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { MONOTRIBUTO_CATEGORIES, MONOTRIBUTO_FORM } from "@/features/income/constants"
import { monotributoSchema, type MonotributoValues } from "@/features/income/schemas/monotributo-schema"
import { ApiError } from "@/lib/api-client"

const EMPTY_VALUES = { category: "", fee: "", fee_due_day: "", add_fee_to_expenses: false }

const CATEGORY_ITEMS = MONOTRIBUTO_CATEGORIES.map((value) => ({ value, label: MONOTRIBUTO_FORM.categoryOption(value) }))

type MonotributoFormProps = {
  onSubmit: (values: MonotributoValues) => void | Promise<void>
  onCancel: () => void
  initialValues?: Partial<z.input<typeof monotributoSchema>>
}

function MonotributoForm({ onSubmit, onCancel, initialValues }: MonotributoFormProps) {
  const {
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(monotributoSchema), defaultValues: { ...EMPTY_VALUES, ...initialValues } })
  const [category, fee, feeDueDay, addFee] = useWatch({
    control,
    name: ["category", "fee", "fee_due_day", "add_fee_to_expenses"],
  })
  const canAddFee = fee.trim() !== "" && feeDueDay !== ""

  async function submit(values: MonotributoValues) {
    try {
      await onSubmit(values)
    } catch (error) {
      setError("root", {
        message: error instanceof ApiError && error.status === 422 ? MONOTRIBUTO_FORM.failed : MONOTRIBUTO_FORM.unexpected,
      })
    }
  }

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(submit)}>
      <Field>
        <FieldLabel htmlFor="monotributo-category">{MONOTRIBUTO_FORM.category}</FieldLabel>
        <Select
          items={CATEGORY_ITEMS}
          value={category === "" ? null : category}
          onValueChange={(next) => {
            const chosen = MONOTRIBUTO_CATEGORIES.find((option) => option === next)
            if (chosen) setValue("category", chosen, { shouldValidate: true })
          }}
        >
          <SelectTrigger
            id="monotributo-category"
            aria-invalid={errors.category ? true : undefined}
            aria-describedby={errors.category ? "monotributo-category-error" : undefined}
          >
            <SelectValue placeholder={MONOTRIBUTO_FORM.categoryPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            {CATEGORY_ITEMS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError id="monotributo-category-error" errors={[errors.category]} />
      </Field>

      <Field>
        <FieldLabel htmlFor="monotributo-fee">{MONOTRIBUTO_FORM.fee}</FieldLabel>
        <MoneyInput
          id="monotributo-fee"
          value={fee}
          onValueChange={(next) => setValue("fee", next, { shouldValidate: !!errors.fee })}
          aria-invalid={errors.fee ? true : undefined}
          aria-describedby={errors.fee ? "monotributo-fee-error" : undefined}
        />
        <FieldError id="monotributo-fee-error" errors={[errors.fee]} />
      </Field>

      <Field>
        <FieldLabel htmlFor="monotributo-due-day">{MONOTRIBUTO_FORM.dueDay}</FieldLabel>
        <DaySelect id="monotributo-due-day" value={feeDueDay} onChange={(next) => setValue("fee_due_day", next)} />
      </Field>

      <Field>
        <div className="flex items-center gap-3">
          <Switch
            id="monotributo-add-fee"
            checked={addFee}
            onCheckedChange={(next) => setValue("add_fee_to_expenses", next, { shouldValidate: !!errors.add_fee_to_expenses })}
            aria-describedby="monotributo-add-fee-help"
          />
          <FieldLabel htmlFor="monotributo-add-fee">{MONOTRIBUTO_FORM.addToExpenses}</FieldLabel>
        </div>
        <p id="monotributo-add-fee-help" className="text-sm text-muted-foreground">
          {canAddFee ? "" : MONOTRIBUTO_FORM.addToExpensesHelp}
        </p>
        <FieldError errors={[errors.add_fee_to_expenses]} />
      </Field>

      <FieldError errors={[errors.root]} />
      <OverlayFooter>
        <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
          {MONOTRIBUTO_FORM.submit}
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={onCancel}>
          {MONOTRIBUTO_FORM.cancel}
        </Button>
      </OverlayFooter>
    </form>
  )
}

export { MonotributoForm }
