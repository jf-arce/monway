import { useQuery } from "@tanstack/react-query"
import { Navigate } from "react-router"
import { Title } from "@/components/title"
import { ONBOARDING_PATH } from "@/config/paths"
import { meQuery } from "@/features/users/api/me"
import { useSpace } from "@/hooks/use-space"

function HomePage() {
  const space = useSpace()
  if (space.kind === "household") return <Title>Inicio</Title>
  return <PersonalHome />
}

function PersonalHome() {
  const me = useQuery(meQuery)

  // Primeros pasos aparece al entrar a Inicio de Personal, no al registrarse: con Google registrarse e ingresar son el mismo botón.
  // Se resuelve acá y no en un loader porque un loader demora la navegación y deja montada la pantalla que se está dejando (por ejemplo al salir de un hogar).
  // Si falla /users/me se muestra Inicio.
  if (me.isPending) return null
  if (me.data?.needs_onboarding) return <Navigate to={ONBOARDING_PATH} replace />
  return <Title>Inicio</Title>
}

export { HomePage }
