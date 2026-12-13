import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { Provider } from "@/features/payment-methods/utils/provider-options"

type ProviderIconProps = {
  provider: Pick<Provider, "label" | "logo">
  // En lugar de la inicial, por ejemplo para "Otra"
  fallback?: ReactNode
  className?: string
}

const LOGO_BASE = "/provider-logos/"

// Logo de la marca o, si todavía no hay archivo, su inicial. Siempre en un cuadrado redondeado
function ProviderIcon({ provider, fallback, className }: ProviderIconProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted text-sm font-semibold text-foreground",
        className,
      )}
    >
      {provider.logo ? (
        <img src={`${LOGO_BASE}${provider.logo}`} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        (fallback ?? provider.label.charAt(0).toUpperCase())
      )}
    </span>
  )
}

export { ProviderIcon }
