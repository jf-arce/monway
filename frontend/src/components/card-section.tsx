import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardTitle } from "@/components/ui/card"

type CardSectionProps = {
  // Va en el `aria-labelledby` de la región
  id: string
  title: string
  count?: number
  // A la derecha del título
  action?: ReactNode
  // Debajo del título y pegada a él, arriba de la card: herramientas de la lista, como buscar, filtrar o la acción principal
  toolbar?: ReactNode
  children: ReactNode
  // Para cambiar el color de la card
  cardClassName?: string
  // Para secciones sin acción: el encabezado no reserva el alto de un botón y queda más cerca de la card
  compact?: boolean
}

// Región con el título arriba de la card. El encabezado mide lo mismo con botón o sin él,
// así todas las secciones quedan a la misma distancia (salvo que sea `compact`)
function CardSection({ id, title, count, action, toolbar, children, cardClassName, compact }: CardSectionProps) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", !toolbar && !compact && "min-h-(--input-button-height)")}>
          <CardTitle className="flex items-baseline gap-2">
            <h2 id={id}>{title}</h2>
            {count !== undefined && <span className="text-sm font-normal text-muted-foreground tabular-nums">{count}</span>}
          </CardTitle>
          {action}
        </div>
        {toolbar}
      </div>
      <Card className={cardClassName}>
        <CardContent>{children}</CardContent>
      </Card>
    </section>
  )
}

// Compensa el padding (12 px) y el borde (1 px) del `Item`: el texto queda alineado con el padding
// de la card y el fondo de hover sobresale
function CardRow({ children }: { children: ReactNode }) {
  return <div className="-mx-3.25 py-1">{children}</div>
}

// Para el contenedor de las filas: descuenta su aire de arriba y de abajo (4 px de la fila y 12 px entre el borde del
// `Item` de 64 px y su ícono de 40 px), así el ícono queda a la misma distancia del borde de la card arriba, abajo y a los lados
const CARD_ROWS = "-my-4 flex flex-col divide-y"

export { CARD_ROWS, CardRow, CardSection }
