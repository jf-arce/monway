import { cn } from "cn"
import type { ReactNode } from "react"
import { Card, CardContent } from "@/components/ui/card"

type SummaryCardProps = {
  // Nombre de la región
  region: string
  label: ReactNode
  value: string
  // El detalle, debajo de la cifra
  children?: ReactNode
  // Segunda columna, que en angosto va debajo
  aside?: ReactNode
}

// El resumen de las vistas de Gastos: etiqueta, cifra y detalle siempre en el mismo lugar
function SummaryCard({ region, label, value, children, aside }: SummaryCardProps) {
  return (
    <section aria-label={region} className="@container tabular-nums">
      <Card>
        <CardContent className={cn(aside && "grid gap-4 @2xl:grid-cols-2 @2xl:gap-8")}>
          <div className="flex min-w-0 flex-col gap-2">
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">{label}</span>
            <span className="text-3xl font-semibold tracking-tight text-balance @sm:text-4xl">{value}</span>
            {children}
          </div>
          {aside && <div className="min-w-0 border-t pt-4 @2xl:border-t-0 @2xl:border-l @2xl:pt-0 @2xl:pl-8">{aside}</div>}
        </CardContent>
      </Card>
    </section>
  )
}

export { SummaryCard }
