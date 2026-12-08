import { isRouteErrorResponse, useRouteError } from "react-router"
import { NotFoundPage } from "@/app/pages/not-found"
import { Button } from "@/components/ui/button"
import { Title } from "@/components/title"

function RouteErrorPage() {
  const error = useRouteError()

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <Title>Algo salió mal</Title>
      <p className="text-muted-foreground">Probá recargar la página.</p>
      <Button onClick={() => window.location.reload()}>Recargar</Button>
    </main>
  )
}

export { RouteErrorPage }
