import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useMatch, useNavigate } from "react-router"
import { login, sessionQuery, signup } from "@/features/auth/api/auth-api"
import { GoogleSignIn } from "@/features/auth/components/google-sign-in"
import { LoginForm } from "@/features/auth/components/login-form"
import { SignupForm } from "@/features/auth/components/signup-form"
import { PERSONAL_HOME, paths } from "@/config/paths"
import { AuthHeader } from "./auth-header"

function AuthForm() {
  const isRegister = useMatch(paths.auth.register)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  async function enter() {
    // Se descarta la sesión guardada para que el loader la vuelva a pedir
    queryClient.removeQueries({ queryKey: sessionQuery.queryKey })
    await navigate(PERSONAL_HOME)
  }

  const loginMutation = useMutation({ mutationFn: login, onSuccess: enter })
  const signupMutation = useMutation({ mutationFn: signup, onSuccess: enter })

  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      {isRegister ? (
        <>
          <AuthHeader title="Creá tu cuenta" question="¿Ya tenés cuenta?" linkText="Iniciá sesión" to={paths.auth.login} />
          <SignupForm onSubmit={signupMutation.mutateAsync} />
        </>
      ) : (
        <>
          <AuthHeader title="Hola de nuevo" question="¿No tenés cuenta?" linkText="Registrate" to={paths.auth.register} />
          <div className="flex flex-col gap-4">
            <GoogleSignIn />
            <LoginForm onSubmit={loginMutation.mutateAsync} />
          </div>
        </>
      )}
    </div>
  )
}

export { AuthForm }
