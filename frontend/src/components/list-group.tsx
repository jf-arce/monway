import { cn } from "cn"
import { ChevronDown } from "lucide-react"
import { type ReactNode, useId, useState } from "react"
import { Card } from "@/components/ui/card"

type ListGroupProps = {
  title: string
  // Lo que suma el grupo, ya formateado
  total?: string
  // El grupo que pide atención se ve con el título en ámbar
  urgent?: boolean
  // Un grupo que nadie necesita mirar arranca cerrado
  collapsed?: boolean
  children: ReactNode
}

// Las dos pestañas de Gastos usan este mismo grupo, así no salta el layout al cambiar
function ListGroup({ title, total, urgent = false, collapsed = false, children }: ListGroupProps) {
  const [open, setOpen] = useState(!collapsed)
  const listId = useId()
  const heading = (
    <>
      <span className={cn("flex items-center gap-2", urgent && "text-warning")}>
        {urgent && <span aria-hidden className="size-2 rounded-full bg-warning" />}
        {title}
        {collapsed && <ChevronDown aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />}
      </span>
      {total && <span className="font-normal text-muted-foreground tabular-nums">{total}</span>}
    </>
  )

  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">
        {collapsed ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            className="flex min-h-11 w-full items-center justify-between gap-4 rounded-md px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setOpen(!open)}
          >
            {heading}
          </button>
        ) : (
          <span className="flex items-baseline justify-between gap-4 px-1">{heading}</span>
        )}
      </h2>
      {open && (
        <Card id={listId} className="relative gap-0 overflow-hidden py-0 sm:py-0">
          <ul className="divide-y">{children}</ul>
        </Card>
      )}
    </section>
  )
}

export { ListGroup }
