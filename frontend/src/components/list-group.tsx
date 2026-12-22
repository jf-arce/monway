import { cn } from "cn"
import type { ReactNode } from "react"
import { Card } from "@/components/ui/card"

type ListGroupProps = {
  title: string
  // Lo que suma el grupo, ya formateado
  total?: string
  // El grupo que pide atención se ve con el título en ámbar
  urgent?: boolean
  children: ReactNode
}

// Las dos pestañas de Gastos usan este mismo grupo, así no salta el layout al cambiar
function ListGroup({ title, total, urgent = false, children }: ListGroupProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="flex items-baseline justify-between gap-4 px-1 text-sm font-medium">
        <span className={cn("flex items-center gap-2", urgent && "text-warning")}>
          {urgent && <span aria-hidden className="size-2 rounded-full bg-warning" />}
          {title}
        </span>
        {total && <span className="font-normal text-muted-foreground tabular-nums">{total}</span>}
      </h2>
      <Card className="relative gap-0 overflow-hidden py-0 sm:py-0">
        <ul className="divide-y">{children}</ul>
      </Card>
    </section>
  )
}

export { ListGroup }
