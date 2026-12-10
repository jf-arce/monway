import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { Title } from "@/components/title"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { paths } from "@/config/paths"
import { logout, sessionQuery } from "@/features/auth/api/auth-api"
import { ERRORS } from "@/features/auth/constants"

// Provisorio, hasta que exista Inicio
function HomePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: user } = useQuery(sessionQuery)
  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: async () => {
      // Se borra todo para no dejar datos de esta cuenta en caché
      queryClient.clear()
      await navigate(paths.auth.login)
    },
  })

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-4 px-5 py-8">
      <Title>Inicio</Title>
      <p className="text-sm text-muted-foreground">{user?.email}</p>
      <Button variant="outline" size="lg" disabled={logoutMutation.isPending} onClick={() => logoutMutation.mutate()}>
        Cerrar sesión
      </Button>
      {logoutMutation.isError && <FieldError>{ERRORS.unexpected}</FieldError>}
    </main>
  )
}

export { HomePage }
