import type { SubmitEvent } from "react"
import { useMatch, useNavigate } from "react-router"
import { GoogleIcon } from "@/features/auth/components/google-icon"
import { PasswordInput } from "@/features/auth/components/password-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Title } from "@/components/title"
import { paths } from "@/config/paths"

// TODO: conectar con la autenticación
function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
  event.preventDefault()
}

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
        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="login-email">Correo</Label>
            <Input id="login-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="login-password">Contraseña</Label>
            <PasswordInput id="login-password" name="password" autoComplete="current-password" required />
            {/* Sin la altura de botón porque se lee como texto; el área táctil se extiende con after: */}
            <Button type="button" variant="link" className="relative h-auto justify-self-end p-0 focus-visible:ring-1 after:absolute after:inset-x-0 after:-top-2 after:-bottom-4">
              ¿Olvidaste tu contraseña?
            </Button>
          </div>
          <Button type="submit" size="lg">Ingresar</Button>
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
      </TabsContent>

      <TabsContent value={paths.auth.register} className="flex flex-col gap-7">
        <header>
          <Title as="h2">Creá tu cuenta</Title>
          <p className="mt-2 text-muted-foreground">Completá tus datos para empezar</p>
        </header>
        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
            <div className="grid gap-2">
              <Label htmlFor="signup-first-name">Nombre</Label>
              <Input id="signup-first-name" name="first_name" autoComplete="given-name" maxLength={150} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signup-last-name">Apellido</Label>
              <Input id="signup-last-name" name="last_name" autoComplete="family-name" maxLength={150} required />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="signup-email">Correo</Label>
            <Input id="signup-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="signup-password">Contraseña</Label>
            <PasswordInput
              id="signup-password"
              name="password"
              autoComplete="new-password"
              required
              pattern="(?=.*[A-Z])(?=.*\d).{8,}"
              title="Mínimo 8 caracteres, una mayúscula y un número"
            />
            <p className="text-xs text-muted-foreground">Mínimo 8 caracteres, una mayúscula y un número.</p>
          </div>
          <div className="flex min-h-11 items-center gap-3">
            <Switch id="signup-terms" name="terms" required />
            <Label htmlFor="signup-terms">Acepto los términos y la política de privacidad</Label>
          </div>
          <Button type="submit" size="lg">Crear cuenta</Button>
        </form>
      </TabsContent>
    </Tabs>
  )
}

export { AuthForm }
