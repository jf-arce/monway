import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ColorPicker } from "@/features/households/components/color-picker"
import { SpaceAvatar } from "@/features/households/components/space-avatar"
import { CREATE_HOUSEHOLD, DEFAULT_HOUSEHOLD_COLOR, HOUSEHOLD_NAME_MAX_LENGTH } from "@/features/households/constants"
import { householdSchema, type HouseholdValues } from "@/features/households/schemas/household-schema"
import { ApiError } from "@/lib/api-client"

type HouseholdFormProps = {
  onSubmit: (values: HouseholdValues) => void | Promise<void>
  onCancel: () => void
  initialValues?: HouseholdValues
  submitLabel?: string
  failedMessage?: string
}

function HouseholdForm({
  onSubmit,
  onCancel,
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
    <form noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(submit)}>
      <div className="flex items-center gap-4" aria-label={CREATE_HOUSEHOLD.preview} role="group">
        <SpaceAvatar name={name || CREATE_HOUSEHOLD.namePlaceholder} color={color} size="xl" />
        <span className="min-w-0 truncate text-lg font-semibold">{name.trim() || CREATE_HOUSEHOLD.namePlaceholder}</span>
      </div>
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
      <FieldError errors={[errors.root]} />
      <OverlayFooter>
        <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
          {submitLabel}
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={onCancel}>
          {CREATE_HOUSEHOLD.cancel}
        </Button>
      </OverlayFooter>
    </form>
  )
}

export { HouseholdForm }
