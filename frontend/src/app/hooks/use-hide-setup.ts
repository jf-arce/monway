import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ONBOARDING } from "@/features/onboarding/constants"
import { hideSetup, type Me, meQuery } from "@/features/users/api/me"

function useHideSetup() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: hideSetup,
    onSuccess: () => queryClient.setQueryData<Me>(meQuery.queryKey, (me) => me && { ...me, setup_hidden: true }),
    onError: () => toast.error(ONBOARDING.hideFailed),
  })
}

export { useHideSetup }
