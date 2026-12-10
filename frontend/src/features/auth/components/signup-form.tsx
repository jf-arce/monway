import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { PasswordInput } from "@/features/auth/components/password-input"
import { PhoneField } from "@/features/auth/components/phone-field"
import { NAME_MAX_LENGTH, PASSWORD_RULE } from "@/features/auth/constants"
import { signupSchema, type SignupValues } from "@/features/auth/schemas/auth-schemas"
import { fieldErrorProps } from "@/features/auth/utils/field-error-props"

const DEFAULT_VALUES = { first_name: "", last_name: "", email: "", phone: "", password: "", terms: false }

function SignupForm({ onSubmit }: { onSubmit: (values: SignupValues) => void | Promise<void> }) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ mode: "onTouched", resolver: zodResolver(signupSchema), defaultValues: DEFAULT_VALUES })

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-5 sm:grid-cols-2 sm:items-start sm:gap-3">
        <Field>
          <FieldLabel htmlFor="signup-first-name">Nombre</FieldLabel>
          <Input id="signup-first-name" autoComplete="given-name" maxLength={NAME_MAX_LENGTH} {...register("first_name")} {...fieldErrorProps("signup-first-name", errors.first_name)} />
          <FieldError id="signup-first-name-error" errors={[errors.first_name]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="signup-last-name">Apellido</FieldLabel>
          <Input id="signup-last-name" autoComplete="family-name" maxLength={NAME_MAX_LENGTH} {...register("last_name")} {...fieldErrorProps("signup-last-name", errors.last_name)} />
          <FieldError id="signup-last-name-error" errors={[errors.last_name]} />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="signup-email">Correo</FieldLabel>
        <Input id="signup-email" type="email" autoComplete="email" {...register("email")} {...fieldErrorProps("signup-email", errors.email)} />
        <FieldError id="signup-email-error" errors={[errors.email]} />
      </Field>
      <Controller
        name="phone"
        control={control}
        render={({ field }) => (
          <PhoneField
            id="signup-phone"
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            inputRef={field.ref}
            error={errors.phone}
          />
        )}
      />
      <Field>
        <FieldLabel htmlFor="signup-password">Contraseña</FieldLabel>
        <PasswordInput id="signup-password" autoComplete="new-password" {...register("password")} {...fieldErrorProps("signup-password", errors.password)} />
        {errors.password ? (
          <FieldError id="signup-password-error" errors={[errors.password]} />
        ) : (
          <FieldDescription className="text-xs">{PASSWORD_RULE}</FieldDescription>
        )}
      </Field>
      <Controller
        name="terms"
        control={control}
        render={({ field }) => (
          <Field>
            <div className="flex min-h-11 items-center gap-3">
              <Switch
                id="signup-terms"
                ref={field.ref}
                checked={field.value}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                {...fieldErrorProps("signup-terms", errors.terms)}
              />
              <FieldLabel htmlFor="signup-terms">Acepto los términos y la política de privacidad</FieldLabel>
            </div>
            <FieldError id="signup-terms-error" errors={[errors.terms]} />
          </Field>
        )}
      />
      <Button type="submit" size="lg" disabled={isSubmitting}>Crear cuenta</Button>
    </form>
  )
}

export { SignupForm }
