import { Link } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { Title } from "@/components/title"
import { PERSONAL_HOME } from "@/config/paths"

function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <Title>No encontramos esa página</Title>
      <p className="text-muted-foreground">Revisá la dirección o volvé al inicio.</p>
      <Link to={PERSONAL_HOME} className={buttonVariants()}>
        Volver al inicio
      </Link>
    </main>
  )
}

export { NotFoundPage }
