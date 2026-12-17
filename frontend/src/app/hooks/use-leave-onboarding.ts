import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { ONBOARDING } from "@/features/onboarding/constants"
import { finishOnboarding, type Me, meQuery } from "@/features/users/api/me"

// Salir de Primeros pasos lo marca como terminado: se guarda primero y recién después se navega,
// así que si falla la persona se queda donde está y puede reintentar
function useLeaveOnboarding() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const finish = useMutation({
    mutationFn: finishOnboarding,
    onSuccess: () => queryClient.setQueryData<Me>(meQuery.queryKey, (me) => me && { ...me, needs_onboarding: false }),
  })

  async function leave(to: string) {
    try {
      await finish.mutateAsync()
    } catch {
      toast.error(ONBOARDING.saveFailed)
      return
    }
    void navigate(to)
  }

  return { leave, isPending: finish.isPending }
}

export { useLeaveOnboarding }
