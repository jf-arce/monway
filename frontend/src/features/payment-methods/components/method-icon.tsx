import { Banknote, CreditCard, Landmark, type LucideIcon, Wallet } from "lucide-react"
import { IconTile } from "@/components/reui/icon-tile"
import type { PaymentMethod } from "@/features/payment-methods/api/payment-methods"
import type { PaymentMethodKind } from "@/features/payment-methods/constants"
import { ProviderIcon } from "@/features/payment-methods/components/provider-icon"
import { bankOf, providerOf } from "@/features/payment-methods/utils/provider-options"

const KIND_ICONS: Record<PaymentMethodKind, LucideIcon> = {
  account: Landmark,
  credit_card: CreditCard,
  wallet: Wallet,
  cash: Banknote,
}

type MethodIconProps = {
  method: Pick<PaymentMethod, "kind" | "bank" | "provider">
  // `xs` es el que va dentro de una fila, junto al nombre del medio
  size?: "default" | "sm" | "xs"
}

// Logo del banco o de la marca y, si no hay, el ícono del tipo
function MethodIcon({ method, size = "default" }: MethodIconProps) {
  const Icon = KIND_ICONS[method.kind]
  // En una tarjeta o una cuenta el logo del banco distingue más que el de la marca
  const provider = bankOf(method.bank) ?? providerOf(method.provider)

  if (size === "xs") {
    return provider ? (
      <ProviderIcon provider={provider} className="size-5 rounded text-xs" />
    ) : (
      <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    )
  }
  if (provider) return <ProviderIcon provider={provider} className={size === "sm" ? "size-6 rounded-md text-xs" : undefined} />
  return (
    <IconTile size={size === "sm" ? "xs" : "default"}>
      <Icon aria-hidden />
    </IconTile>
  )
}

export { KIND_ICONS, MethodIcon }
