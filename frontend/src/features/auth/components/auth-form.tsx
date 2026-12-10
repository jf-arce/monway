import { Link, useMatch } from "react-router"
import { LoginForm } from "@/features/auth/components/login-form"
import { SignupForm } from "@/features/auth/components/signup-form"
import { Title } from "@/components/title"
import { paths } from "@/config/paths"
import type { LoginValues, SignupValues } from "@/features/auth/schemas/auth-schemas"

// TODO: conectar con la autenticación. Los valores llegan validados.
const handleLogin: (values: LoginValues) => void = () => {}
const handleSignup: (values: SignupValues) => void = () => {}

function AuthHeader({ title, question, linkText, to }: { title: string; question: string; linkText: string; to: string }) {
  return (
    <header>
      <Title as="h2">{title}</Title>
      <p className="mt-2 text-sm text-muted-foreground">
        {question}{" "}
        {/* Se lee como texto; el área táctil se extiende con after: */}
        <Link to={to} className="relative font-medium text-primary underline-offset-4 outline-none after:absolute after:inset-x-0 after:-inset-y-3 hover:underline focus-visible:underline">
          {linkText}
        </Link>
      </p>
    </header>
  )
}

function AuthForm() {
  const isRegister = useMatch(paths.auth.register)

  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      {isRegister ? (
        <>
          <AuthHeader title="Creá tu cuenta" question="¿Ya tenés cuenta?" linkText="Iniciá sesión" to={paths.auth.login} />
          <SignupForm onSubmit={handleSignup} />
        </>
      ) : (
        <>
          <AuthHeader title="Hola de nuevo" question="¿No tenés cuenta?" linkText="Registrate" to={paths.auth.register} />
          <LoginForm onSubmit={handleLogin} />
        </>
      )}
    </div>
  )
}

export { AuthForm }
