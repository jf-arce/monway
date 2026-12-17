import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"
import { useLocation, useNavigate } from "react-router"
import { toast } from "sonner"
import { ONBOARDING } from "@/features/onboarding/constants"
import { finishOnboarding, type Me, meQuery } from "@/features/users/api/me"

// Salir de Primeros pasos lo marca como terminado: se guarda primero y recién después se navega,
// así que si falla la persona se queda donde está y puede reintentar
function useLeaveOnboarding() {
  const navigate = useNavigate()
  const location = useLocation()
  const here = useRef(location.key)
  useEffect(() => {
    here.current = location.key
  }, [location.key])
  const queryClient = useQueryClient()
  const finish = useMutation({
    mutationFn: finishOnboarding,
    onSuccess: () => queryClient.setQueryData<Me>(meQuery.queryKey, (me) => me && { ...me, needs_onboarding: false }),
  })

  async function leave(to: string) {
    const startedAt = here.current
    try {
      await finish.mutateAsync()
    } catch {
      toast.error(ONBOARDING.saveFailed)
      return
    }
    // Si mientras se guardaba la persona abrió otra pantalla, no se le quita de las manos
    if (here.current === startedAt) void navigate(to)
  }

  return { leave, isPending: finish.isPending }
}

export { useLeaveOnboarding }
