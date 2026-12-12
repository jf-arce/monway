import { Link, Outlet, useLoaderData } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { Title } from "@/components/title"
import { PERSONAL_HOME } from "@/config/paths"
import { NO_ACCESS } from "@/features/households/constants"

type HouseholdAccess = { hasAccess: boolean }

// Un hogar ajeno o inexistente no se distingue de uno que no hay: el backend responde 404 en los dos casos
function HouseholdGate() {
  const { hasAccess } = useLoaderData<HouseholdAccess>()

  if (hasAccess) return <Outlet />

  return (
    <div className="flex flex-col items-start gap-4">
      <Title>{NO_ACCESS.title}</Title>
      <p className="text-muted-foreground">{NO_ACCESS.description}</p>
      <Link to={PERSONAL_HOME} className={buttonVariants()}>
        {NO_ACCESS.action}
      </Link>
    </div>
  )
}

export { HouseholdGate }
export type { HouseholdAccess }
