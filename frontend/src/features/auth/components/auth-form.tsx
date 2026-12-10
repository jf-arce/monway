import { useMatch, useNavigate } from "react-router"
import { LoginForm } from "@/features/auth/components/login-form"
import { SignupForm } from "@/features/auth/components/signup-form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Title } from "@/components/title"
import { paths } from "@/config/paths"
import type { LoginValues, SignupValues } from "@/features/auth/schemas/auth-schemas"

// TODO: conectar con la autenticación. Los valores llegan validados.
const handleLogin: (values: LoginValues) => void = () => {}
const handleSignup: (values: SignupValues) => void = () => {}

function AuthForm() {
  const navigate = useNavigate()
  const tab = useMatch(paths.auth.register) ? paths.auth.register : paths.auth.login

  return (
    <Tabs value={tab} onValueChange={(path: string) => navigate(path)} className="w-full max-w-sm gap-7">
      <TabsList className="w-full">
        <TabsTrigger value={paths.auth.login}>Iniciar sesión</TabsTrigger>
        <TabsTrigger value={paths.auth.register}>Registrarse</TabsTrigger>
      </TabsList>

      <TabsContent value={paths.auth.login} className="flex flex-col gap-7">
        <header>
          <Title as="h2">Hola de nuevo</Title>
          <p className="mt-2 text-muted-foreground">Ingresá con tu correo o cuenta de Google.</p>
        </header>
        <LoginForm onSubmit={handleLogin} />
      </TabsContent>

      <TabsContent value={paths.auth.register} className="flex flex-col gap-7">
        <header>
          <Title as="h2">Creá tu cuenta</Title>
          <p className="mt-2 text-muted-foreground">Completá tus datos para empezar</p>
        </header>
        <SignupForm onSubmit={handleSignup} />
      </TabsContent>
    </Tabs>
  )
}

export { AuthForm }
