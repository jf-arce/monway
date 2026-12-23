import { cn } from "cn"
import type { ReactNode } from "react"
import { Card } from "@/components/ui/card"

type HeadingProps = {
  title: string
  // Lo que suma el grupo, ya formateado
  total?: string
  // El grupo que pide atención se ve con el título en ámbar
  urgent?: boolean
  className?: string
}

function GroupHeading({ title, total, urgent = false, className }: HeadingProps) {
  return (
    <h2 className={cn("flex items-baseline justify-between gap-4 text-sm font-medium", className)}>
      <span className={cn("flex items-center gap-2", urgent && "text-warning")}>
        {urgent && <span aria-hidden className="size-2 rounded-full bg-warning" />}
        {title}
      </span>
      {total && <span className="font-normal text-muted-foreground tabular-nums">{total}</span>}
    </h2>
  )
}

// La card de una lista: sin padding, las filas lo traen
function ListCard({ children }: { children: ReactNode }) {
  // El contorno va del mismo color que los divisores: con el anillo tenue de `Card`, la lista parece abierta
  return <Card className="relative gap-0 overflow-hidden border py-0 ring-0 sm:py-0">{children}</Card>
}

// Un grupo con su card, para los que se miran por separado
function ListGroup({ children, ...heading }: HeadingProps & { children: ReactNode }) {
  return (
    <section aria-label={heading.title} className="flex flex-col gap-2">
      <GroupHeading {...heading} className="px-1" />
      <ListCard>
        <ul className="divide-y">{children}</ul>
      </ListCard>
    </section>
  )
}

// Un tramo dentro de una card compartida, como cada día de la lista de gastos
function ListSection({ children, ...heading }: HeadingProps & { children: ReactNode }) {
  return (
    <section aria-label={heading.title}>
      <GroupHeading {...heading} className="border-b bg-muted/40 px-4 py-2" />
      <ul className="divide-y">{children}</ul>
    </section>
  )
}

export { ListCard, ListGroup, ListSection }
