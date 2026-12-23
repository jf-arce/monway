import { cn } from "cn"
import { Check, ChevronDown } from "lucide-react"
import { type ReactNode, useId, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"

type Metric = {
  label: string
  value: string
  // Segunda línea, debajo del valor
  detail?: string
  // Lo que todavía pide hacer algo
  highlight?: boolean
  // Sin nada pendiente
  done?: boolean
  // Lo que se abre debajo al tocar la fila
  expanded?: ReactNode
}

function MetricRow({ label, value, detail, highlight, done, expanded }: Metric) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const content = (
    <>
      {done && <Check aria-hidden className="size-4 text-primary" />}
      {value}
    </>
  )

  return (
    <div className="flex flex-col gap-1">
      <div
        className={cn(
          "flex items-baseline justify-between gap-3",
          expanded && "relative -mx-1 min-h-11 items-center rounded-md px-1 hover:bg-muted/60",
        )}
      >
        <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
        <dd className={cn("flex min-w-0 flex-col items-end text-right text-balance", highlight && "text-warning")}>
          <span className="flex items-center gap-1.5 text-lg font-semibold">
            {expanded ? (
              // El botón cubre toda la fila
              <button
                type="button"
                aria-label={`${label}: ${value}`}
                aria-expanded={open}
                aria-controls={id}
                className="flex cursor-pointer items-center gap-1.5 text-right outline-none after:absolute after:inset-0 after:rounded-md after:border after:border-transparent focus-visible:after:border-ring"
                onClick={() => setOpen(!open)}
              >
                {content}
                <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
              </button>
            ) : (
              content
            )}
          </span>
          {detail && <span className={cn("text-sm", !highlight && "text-muted-foreground")}>{detail}</span>}
        </dd>
      </div>
      {expanded && (
        <dd id={id} hidden={!open}>
          {expanded}
        </dd>
      )}
    </div>
  )
}

// Las cifras secundarias del resumen, una por fila
function SummaryMetrics({ metrics, className }: { metrics: readonly Metric[]; className?: string }) {
  if (metrics.length === 0) return null
  return (
    <dl className={cn("flex flex-col gap-2", className)}>
      {metrics.map((metric) => (
        <MetricRow key={metric.label} {...metric} />
      ))}
    </dl>
  )
}

type SummaryCardProps = {
  // Nombre de la región
  region: string
  label: ReactNode
  value: string
  // El detalle, debajo de la cifra
  children?: ReactNode
  // Segunda columna, que en angosto va debajo
  aside?: ReactNode
  // Debajo de las dos columnas, a todo el ancho
  footer?: ReactNode
}

// El resumen de las vistas de Gastos: etiqueta, cifra y detalle siempre en el mismo lugar
function SummaryCard({ region, label, value, children, aside, footer }: SummaryCardProps) {
  return (
    <section aria-label={region} className="@container tabular-nums">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className={cn(aside && "grid gap-4 @2xl:grid-cols-2 @2xl:gap-8")}>
            <div className="flex min-w-0 flex-col gap-2">
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">{label}</span>
              <span className="text-3xl font-semibold tracking-tight text-balance @sm:text-4xl">{value}</span>
              {children}
            </div>
            {aside && <div className="min-w-0 border-t pt-4 @2xl:border-t-0 @2xl:border-l @2xl:pt-0 @2xl:pl-8">{aside}</div>}
          </div>
          {footer}
        </CardContent>
      </Card>
    </section>
  )
}

export { SummaryCard, SummaryMetrics }
export type { Metric }
