import { Banknote, CreditCard, Landmark, type LucideIcon, Pencil, Trash2, Wallet } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { IconTile } from "@/components/reui/icon-tile"
import { Button, buttonVariants } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import type { PaymentMethod } from "@/features/payment-methods/api/payment-methods"
import { DELETE_PAYMENT_METHOD, KIND_LABELS, KIND_ORDER, PAYMENT_METHODS, type PaymentMethodKind } from "@/features/payment-methods/constants"
import { ProviderIcon } from "@/features/payment-methods/components/provider-icon"
import { bankOf, providerOf } from "@/features/payment-methods/utils/provider-options"
import { deleteError } from "@/features/payment-methods/utils/delete-error"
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
  onDelete: (method: PaymentMethod) => Promise<void>
  onToggleCash: (enabled: boolean) => void
  cashBusy: boolean
}

function MethodRow({ method, to, onDelete }: { method: PaymentMethod; to: string; onDelete: (method: PaymentMethod) => Promise<void> }) {
  const [confirming, setConfirming] = useState(false)
  const Icon = KIND_ICONS[method.kind]
  // En una tarjeta o una cuenta el logo del banco distingue más que el de la marca
  const provider = bankOf(method.bank) ?? providerOf(method.provider)
  const detail = describeMethod(method)

  return (
    <li>
      <CardRow>
        <Item>
          <ItemMedia>
            {provider ? (
              <ProviderIcon provider={provider} />
            ) : (
              <IconTile>
                <Icon aria-hidden />
              </IconTile>
            )}
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="max-w-full">
              <span className="truncate">{method.name}</span>
            </ItemTitle>
            {detail && <ItemDescription className="truncate">{detail}</ItemDescription>}
          </ItemContent>
          <ItemActions className="gap-1">
            <Link
              to={to}
              aria-label={PAYMENT_METHODS.edit(method.name)}
              className={buttonVariants({ variant: "ghost", size: "icon" })}
            >
              <Pencil aria-hidden />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              aria-label={PAYMENT_METHODS.remove(method.name)}
              className="text-destructive hover:text-destructive"
              onClick={() => setConfirming(true)}
            >
              <Trash2 aria-hidden />
            </Button>
          </ItemActions>
        </Item>
      </CardRow>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={DELETE_PAYMENT_METHOD.title}
        description={DELETE_PAYMENT_METHOD.description(method.name)}
        confirmLabel={DELETE_PAYMENT_METHOD.confirm}
        cancelLabel={DELETE_PAYMENT_METHOD.cancel}
        onConfirm={() => onDelete(method)}
        errorMessage={deleteError}
      />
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

function PaymentMethodList({ methods, isPending, isError, onRetry, editPath, onDelete, onToggleCash, cashBusy }: PaymentMethodListProps) {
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
                <MethodRow key={method.id} method={method} to={editPath(method)} onDelete={onDelete} />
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
