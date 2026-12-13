import { Banknote, ChevronRight, CreditCard, Landmark, type LucideIcon, Wallet } from "lucide-react"
import { Link } from "react-router"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import type { PaymentMethod } from "@/features/payment-methods/api/payment-methods"
import { KIND_LABELS, KIND_ORDER, PAYMENT_METHODS, type PaymentMethodKind } from "@/features/payment-methods/constants"
import { describeMethod } from "@/features/payment-methods/utils/describe-method"

const KIND_ICONS: Record<PaymentMethodKind, LucideIcon> = {
  account: Landmark,
  credit_card: CreditCard,
  wallet: Wallet,
  cash: Banknote,
}

type PaymentMethodListProps = {
  methods: PaymentMethod[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // Ruta de edición de un medio
  editPath: (method: PaymentMethod) => string
  onToggleCash: (enabled: boolean) => void
  cashBusy: boolean
}

function MethodRow({ method, to }: { method: PaymentMethod; to: string }) {
  const Icon = KIND_ICONS[method.kind]
  const detail = describeMethod(method)

  return (
    <li>
      <CardRow>
        <Item render={<Link to={to} />}>
          <ItemMedia>
            <IconTile>
              <Icon aria-hidden />
            </IconTile>
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="max-w-full">
              <span className="truncate">{method.name}</span>
            </ItemTitle>
            {detail && <ItemDescription className="truncate">{detail}</ItemDescription>}
          </ItemContent>
          <ItemActions>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </ItemActions>
        </Item>
      </CardRow>
    </li>
  )
}

function CashRow({ enabled, busy, onToggle }: { enabled: boolean; busy: boolean; onToggle: (enabled: boolean) => void }) {
  const Icon = KIND_ICONS.cash

  return (
    <CardRow>
      <Item>
        <ItemMedia>
          <IconTile>
            <Icon aria-hidden />
          </IconTile>
        </ItemMedia>
        <ItemContent className="min-w-0 gap-0.5">
          <ItemTitle>{PAYMENT_METHODS.cash}</ItemTitle>
          <ItemDescription>{PAYMENT_METHODS.cashDescription}</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Switch
            checked={enabled}
            disabled={busy}
            aria-label={PAYMENT_METHODS.cashSwitch}
            onCheckedChange={onToggle}
          />
        </ItemActions>
      </Item>
    </CardRow>
  )
}

function PaymentMethodList({ methods, isPending, isError, onRetry, editPath, onToggleCash, cashBusy }: PaymentMethodListProps) {
  if (isPending) return <Skeleton className="h-48 rounded-xl" aria-busy />

  if (isError || !methods) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{PAYMENT_METHODS.loadFailed}</p>
        <Button variant="outline" onClick={onRetry}>
          {PAYMENT_METHODS.retry}
        </Button>
      </div>
    )
  }

  const hasCash = methods.some((method) => method.kind === "cash")
  const others = methods.filter((method) => method.kind !== "cash")

  return (
    <>
      {others.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{PAYMENT_METHODS.emptyTitle}</EmptyTitle>
            <EmptyDescription>{PAYMENT_METHODS.emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {KIND_ORDER.filter((kind) => kind !== "cash").map((kind) => {
        const group = others.filter((method) => method.kind === kind)
        if (group.length === 0) return null
        return (
          <CardSection key={kind} id={`payment-methods-${kind}`} title={KIND_LABELS[kind].group} count={group.length}>
            <ul className={CARD_ROWS}>
              {group.map((method) => (
                <MethodRow key={method.id} method={method} to={editPath(method)} />
              ))}
            </ul>
          </CardSection>
        )
      })}
      <CardSection id="payment-methods-cash" title={KIND_LABELS.cash.group}>
        <CashRow enabled={hasCash} busy={cashBusy} onToggle={onToggleCash} />
      </CardSection>
    </>
  )
}

export { PaymentMethodList }
