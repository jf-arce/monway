import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { paths } from "@/config/paths"
import { logout } from "@/features/auth/api/auth-api"
import { ERRORS } from "@/features/auth/constants"

function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: logout,
    onSuccess: async () => {
      // Se borra todo para no dejar datos de esta cuenta en caché
      queryClient.clear()
      await navigate(paths.auth.login)
    },
    onError: () => toast.error(ERRORS.unexpected),
  })
}

export { useLogout }
