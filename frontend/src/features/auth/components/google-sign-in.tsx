import { useRef } from "react"
import { useSearchParams } from "react-router"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Separator } from "@/components/ui/separator"
import { paths } from "@/config/paths"
import { PROVIDER_REDIRECT_URL } from "@/features/auth/api/allauth-client"
import { GoogleIcon } from "@/features/auth/components/google-icon"
import { ERRORS } from "@/features/auth/constants"
import { withNext } from "@/features/auth/utils/next-path"
import { getCsrfToken } from "@/lib/csrf"

// El backend vuelve con ?error=<código> si no pudo abrir la sesión
function useProviderError() {
  const [params] = useSearchParams()
  const code = params.get("error")
  if (!code) return null
  return code === "cancelled" ? ERRORS.googleCancelled : ERRORS.googleFailed
}

// Es un formulario y no un fetch porque el navegador tiene que irse a Google
function GoogleSignIn({ next }: { next: string | null }) {
  const csrfInput = useRef<HTMLInputElement>(null)
  const error = useProviderError()

  // El token se lee al enviar, porque cambia al entrar o salir
  function addCsrfToken() {
    if (csrfInput.current) csrfInput.current.value = getCsrfToken()
  }

  return (
    <form method="post" action={PROVIDER_REDIRECT_URL} className="flex flex-col gap-4" onSubmit={addCsrfToken}>
      <input type="hidden" name="provider" value="google" />
      <input type="hidden" name="process" value="login" />
      {/* Con la sesión ya abierta, el login redirige solo a Inicio o, si hay `next`, a la invitación */}
      <input type="hidden" name="callback_url" value={`${window.location.origin}${withNext(paths.auth.login, next)}`} />
      <input type="hidden" name="csrfmiddlewaretoken" ref={csrfInput} />
      <FieldError>{error}</FieldError>
      <Button type="submit" variant="outline" size="lg">
        <GoogleIcon data-icon="inline-start" />
        Continuar con Google
      </Button>
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">o</span>
        <Separator className="flex-1" />
      </div>
    </form>
  )
}

export { GoogleSignIn }
