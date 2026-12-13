import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useMatch, useNavigate, useSearchParams } from "react-router"
import { login, sessionQuery, signup } from "@/features/auth/api/auth-api"
import { GoogleSignIn } from "@/features/auth/components/google-sign-in"
import { LoginForm } from "@/features/auth/components/login-form"
import { SignupForm } from "@/features/auth/components/signup-form"
import { PERSONAL_HOME, paths } from "@/config/paths"
import { readNext, withNext } from "@/features/auth/utils/next-path"
import { AuthHeader } from "./auth-header"

function AuthForm() {
  const isRegister = useMatch(paths.auth.register)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [params] = useSearchParams()
  const next = readNext(params)

  async function enter() {
    // Se descarta la sesión guardada para que el loader la vuelva a pedir
    queryClient.removeQueries({ queryKey: sessionQuery.queryKey })
    await navigate(next ?? PERSONAL_HOME)
  }

  const loginMutation = useMutation({ mutationFn: login, onSuccess: enter })
  const signupMutation = useMutation({ mutationFn: signup, onSuccess: enter })

  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      {isRegister ? (
        <>
          <AuthHeader title="Creá tu cuenta" question="¿Ya tenés cuenta?" linkText="Iniciá sesión" to={withNext(paths.auth.login, next)} />
          <SignupForm onSubmit={signupMutation.mutateAsync} />
        </>
      ) : (
        <>
          <AuthHeader title="Hola de nuevo" question="¿No tenés cuenta?" linkText="Registrate" to={withNext(paths.auth.register, next)} />
          <div className="flex flex-col gap-4">
            <GoogleSignIn next={next} />
            <LoginForm onSubmit={loginMutation.mutateAsync} />
          </div>
        </>
      )}
    </div>
  )
}

export { AuthForm }
