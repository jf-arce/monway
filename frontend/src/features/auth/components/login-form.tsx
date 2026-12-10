import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { GoogleIcon } from "@/features/auth/components/google-icon"
import { PasswordInput } from "@/features/auth/components/password-input"
import { SubmitButton } from "@/features/auth/components/submit-button"
import { loginSchema, type LoginValues } from "@/features/auth/schemas/auth-schemas"
import { fieldErrorProps } from "@/features/auth/utils/field-error-props"
import { showServerErrors } from "@/features/auth/utils/show-server-errors"

const FIELDS = ["email", "password"] as const

function LoginForm({ onSubmit }: { onSubmit: (values: LoginValues) => void | Promise<void> }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ mode: "onTouched", resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } })

  async function submit(values: LoginValues) {
    try {
      await onSubmit(values)
    } catch (error) {
      showServerErrors(error, FIELDS, setError)
    }
  }

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit(submit)}>
      <Field>
        <FieldLabel htmlFor="login-email">Email</FieldLabel>
        <Input id="login-email" type="email" autoComplete="email" {...register("email")} {...fieldErrorProps("login-email", errors.email)} />
        <FieldError id="login-email-error" errors={[errors.email]} />
      </Field>
      <Field>
        <FieldLabel htmlFor="login-password">Contraseña</FieldLabel>
        <PasswordInput id="login-password" autoComplete="current-password" {...register("password")} {...fieldErrorProps("login-password", errors.password)} />
        <FieldError id="login-password-error" errors={[errors.password]} />
        {/* Sin la altura de botón porque se lee como texto; el área táctil se extiende con after: */}
        <Button type="button" variant="link" className="relative h-auto w-auto! self-end p-0 focus-visible:ring-1 after:absolute after:inset-x-0 after:-top-2 after:-bottom-4">
          ¿Olvidaste tu contraseña?
        </Button>
      </Field>
      <FieldError errors={[errors.root]} />
      <SubmitButton loading={isSubmitting}>Ingresar</SubmitButton>
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">o</span>
        <Separator className="flex-1" />
      </div>
      <Button type="button" variant="outline" size="lg">
        <GoogleIcon data-icon="inline-start" />
        Continuar con Google
      </Button>
    </form>
  )
}

export { LoginForm }
