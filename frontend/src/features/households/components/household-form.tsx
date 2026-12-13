import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ColorPicker } from "@/features/households/components/color-picker"
import { SpaceAvatar } from "@/features/households/components/space-avatar"
import { CREATE_HOUSEHOLD, DEFAULT_HOUSEHOLD_COLOR, HOUSEHOLD_NAME_MAX_LENGTH } from "@/features/households/constants"
import { householdSchema, type HouseholdValues } from "@/features/households/schemas/household-schema"
import { ApiError } from "@/lib/api-client"
import { Button } from "@/components/ui/button"

type HouseholdFormProps = {
  onSubmit: (values: HouseholdValues) => void | Promise<void>
  cancel: React.ReactNode
  initialValues?: HouseholdValues
  submitLabel?: string
  failedMessage?: string
}

function HouseholdForm({
  onSubmit,
  cancel,
  initialValues = { name: "", color: DEFAULT_HOUSEHOLD_COLOR },
  submitLabel = CREATE_HOUSEHOLD.submit,
  failedMessage = CREATE_HOUSEHOLD.failed,
}: HouseholdFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(householdSchema), defaultValues: initialValues })
  const [name, color] = useWatch({ control, name: ["name", "color"] })

  async function submit(values: HouseholdValues) {
    try {
      await onSubmit(values)
    } catch (error) {
      setError("root", { message: error instanceof ApiError && error.status === 422 ? failedMessage : CREATE_HOUSEHOLD.unexpected })
    }
  }

  return (
    <form noValidate className="flex max-w-md flex-col gap-4" onSubmit={handleSubmit(submit)}>
      <Field>
        <FieldLabel htmlFor="household-name">{CREATE_HOUSEHOLD.name}</FieldLabel>
        <Input
          id="household-name"
          autoComplete="off"
          maxLength={HOUSEHOLD_NAME_MAX_LENGTH}
          placeholder={CREATE_HOUSEHOLD.namePlaceholder}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "household-name-error" : undefined}
          {...register("name")}
        />
        <FieldError id="household-name-error" errors={[errors.name]} />
      </Field>
      <Field>
        <FieldLabel id="household-color-label">{CREATE_HOUSEHOLD.color}</FieldLabel>
        <ColorPicker
          aria-labelledby="household-color-label"
          value={color}
          onChange={(next) => setValue("color", next, { shouldValidate: true })}
        />
        <FieldError errors={[errors.color]} />
      </Field>
      <div className="flex items-center gap-3 rounded-lg border p-3" aria-label={CREATE_HOUSEHOLD.preview} role="group">
        <SpaceAvatar name={name || CREATE_HOUSEHOLD.namePlaceholder} color={color} />
        <span className="truncate font-medium">{name.trim() || CREATE_HOUSEHOLD.namePlaceholder}</span>
      </div>
      <FieldError errors={[errors.root]} />
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
          {submitLabel}
        </Button>
        {cancel}
      </div>
    </form>
  )
}

export { HouseholdForm }
