import { cn } from "cn"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Card, CardContent } from "@/components/ui/card"

// El color acompaña al ícono y al texto, nunca dice algo por sí solo
const TONES = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary/15 text-primary",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/15 text-destructive",
}

type StatCardProps = {
  label: string
  value: ReactNode
  detail?: ReactNode
  icon: LucideIcon
  tone?: keyof typeof TONES
}

function StatCard({ label, value, detail, icon: Icon, tone = "neutral" }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3">
        <dl className="flex min-w-0 flex-col gap-1 tabular-nums">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-3xl font-semibold wrap-anywhere">{value}</dd>
          {detail && <dd className="text-sm text-muted-foreground">{detail}</dd>}
        </dl>
        <span aria-hidden className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", TONES[tone])}>
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  )
}

// Las cards se reparten todo el ancho, sean dos, tres o cuatro
function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(15rem,100%),1fr))] gap-3">{children}</div>
}

export { StatCard, StatGrid }
