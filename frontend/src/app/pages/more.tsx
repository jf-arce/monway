import { ChevronRight, Home } from "lucide-react"
import { Link } from "react-router"
import { Title } from "@/components/title"
import { spacePath } from "@/config/paths"
import { HOUSEHOLD_SCREEN } from "@/features/households/constants"
import { useSpace } from "@/hooks/use-space"

function MorePage() {
  const space = useSpace()

  return (
    <div className="flex flex-col gap-6">
      <Title>Más</Title>
      {space.kind === "household" && (
        <Link
          to={spacePath(space, "members")}
          className="flex min-h-(--input-button-height) max-w-md items-center gap-3 rounded-lg border px-3 py-2"
        >
          <Home className="size-5" aria-hidden />
          <span className="flex-1 font-medium">{HOUSEHOLD_SCREEN.title}</span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </Link>
      )}
    </div>
  )
}

export { MorePage }
