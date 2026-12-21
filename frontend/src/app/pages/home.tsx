import { useQuery } from "@tanstack/react-query"
import { Navigate } from "react-router"
import { useFirstSteps } from "@/app/hooks/use-first-steps"
import { useHideSetup } from "@/app/hooks/use-hide-setup"
import { HomeOverview } from "@/app/pages/home-overview"
import { Title } from "@/components/title"
import { ONBOARDING_PATH, ONBOARDING_STEPS } from "@/config/paths"
import { PendingSetupCard } from "@/features/onboarding/components/pending-setup-card"
import { meQuery } from "@/features/users/api/me"
import { useSpace } from "@/hooks/use-space"

function HomePage() {
  const space = useSpace()
  if (space.kind === "personal") return <PersonalHome />

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 @container">
      <Title>Inicio</Title>
      <HomeOverview key={space.id} />
    </div>
  )
}

function PersonalHome() {
  const me = useQuery(meQuery)
  const { done, isPending, isError } = useFirstSteps()
  const hide = useHideSetup()

  // Primeros pasos aparece al entrar a Inicio de Personal, no al registrarse: con Google registrarse e ingresar son el mismo botón.
  // Se resuelve acá y no en un loader porque un loader demora la navegación y deja montada la pantalla que se está dejando (por ejemplo al salir de un hogar).
  // Si falla /users/me se muestra Inicio.
  if (me.isPending) return null
  if (me.data?.needs_onboarding) return <Navigate to={ONBOARDING_PATH} replace />

  const pending = ONBOARDING_STEPS.filter((step) => !done.has(step))
  // Sin esperar a que cargue lo hecho, la card aparecería con todo pendiente y se achicaría
  const showSetup = !isPending && !isError && !me.data?.setup_hidden && pending.length > 0

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 @container">
      <Title>Inicio</Title>
      {showSetup && <PendingSetupCard pending={pending} hiding={hide.isPending} onHide={() => hide.mutate()} />}
      <HomeOverview />
    </div>
  )
}

export { HomePage }
