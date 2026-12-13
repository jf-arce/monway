import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Title } from "@/components/title"

type PageHeaderProps = {
  // Por ejemplo, el avatar del hogar
  media?: ReactNode
  title: string
  // Debajo del título, por ejemplo el conteo de miembros
  subtitle?: string
  // Acción a la derecha; baja de línea si no entra
  action?: ReactNode
  className?: string
}

function PageHeader({ media, title, subtitle, action, className }: PageHeaderProps) {
  return (
    <header className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-3", className)}>
      <div className="flex min-w-0 flex-1 basis-52 items-center gap-4">
        {media}
        <div className="flex min-w-0 flex-col gap-1">
          <Title className="min-w-0 leading-tight wrap-anywhere">{title}</Title>
          {subtitle && <p className="text-sm text-muted-foreground tabular-nums">{subtitle}</p>}
        </div>
      </div>
      {action}
    </header>
  )
}

export { PageHeader }
