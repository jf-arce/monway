import { Banknote, CreditCard, Landmark, type LucideIcon, Pencil, Trash2, Wallet } from "lucide-react"
import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"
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
import { motionTransition } from "@/config/motion"
import { cn } from "@/lib/utils"
import type { PaymentMethod } from "@/features/payment-methods/api/payment-methods"
import { DELETE_PAYMENT_METHOD, KIND_LABELS, KIND_ORDER, PAYMENT_METHODS, type PaymentMethodKind } from "@/features/payment-methods/constants"
import { MethodFilters } from "@/features/payment-methods/components/method-filters"
import { ProviderIcon } from "@/features/payment-methods/components/provider-icon"
import { bankOf, providerOf } from "@/features/payment-methods/utils/provider-options"
import { filterMethods, isFiltering, MIN_METHODS_TO_FILTER, NO_FILTER } from "@/features/payment-methods/utils/filter-methods"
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

function MethodRow({
  method,
  to,
  index,
  onDelete,
}: {
  method: PaymentMethod
  to: string
  index: number
  onDelete: (method: PaymentMethod) => Promise<void>
}) {
  const [confirming, setConfirming] = useState(false)
  const Icon = KIND_ICONS[method.kind]
  // En una tarjeta o una cuenta el logo del banco distingue más que el de la marca
  const provider = bankOf(method.bank) ?? providerOf(method.provider)
  const detail = describeMethod(method)

  return (
    <m.li layout layoutDependency={index} transition={motionTransition.layout} exit={{ opacity: 0, scale: 0.98, transition: motionTransition.fade }}>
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
            <Link to={to} aria-label={PAYMENT_METHODS.edit(method.name)} className={buttonVariants({ variant: "ghost", size: "icon" })}>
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
    </m.li>
  )
}

function CashRow({ enabled, busy, onToggle }: { enabled: boolean; busy: boolean; onToggle: (enabled: boolean) => void }) {
  const Icon = KIND_ICONS.cash

  return (
    <ul className={CARD_ROWS}>
      <li>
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
              <Switch checked={enabled} disabled={busy} aria-label={PAYMENT_METHODS.cashSwitch} onCheckedChange={onToggle} />
            </ItemActions>
          </Item>
        </CardRow>
      </li>
    </ul>
  )
}

function PaymentMethodList({ methods, isPending, isError, onRetry, editPath, onDelete, onToggleCash, cashBusy }: PaymentMethodListProps) {
  const [filter, setFilter] = useState(NO_FILTER)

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
  // Si al borrar quedan pocos y la barra se oculta, el filtro viejo no se aplica
  const showFilters = others.length >= MIN_METHODS_TO_FILTER
  const filtering = showFilters && isFiltering(filter)
  const visible = filtering ? filterMethods(others, filter) : others

  return (
    <>
      <CardSection compact id="payment-methods-cash" title={KIND_LABELS.cash.group}>
        <CashRow enabled={hasCash} busy={cashBusy} onToggle={onToggleCash} />
      </CardSection>
      {others.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{PAYMENT_METHODS.emptyTitle}</EmptyTitle>
            <EmptyDescription>{PAYMENT_METHODS.emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {showFilters && <MethodFilters value={filter} onChange={setFilter} />}
      {filtering && (
        <p role="status" className="sr-only">
          {PAYMENT_METHODS.results(visible.length)}
        </p>
      )}
      {filtering && visible.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{PAYMENT_METHODS.noResults}</EmptyTitle>
          </EmptyHeader>
          <Button variant="outline" onClick={() => setFilter(NO_FILTER)}>
            {PAYMENT_METHODS.clearFilters}
          </Button>
        </Empty>
      )}
      <div className="relative flex flex-col gap-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {KIND_ORDER.filter((kind) => kind !== "cash").map((kind) => {
            const group = visible.filter((method) => method.kind === kind)
            if (group.length === 0) return null
            return (
              <m.div key={kind} layout="position" transition={motionTransition.layout} exit={{ opacity: 0, transition: motionTransition.fade }}>
                <CardSection compact id={`payment-methods-${kind}`} title={KIND_LABELS[kind].group} count={group.length}>
                  <ul className={cn(CARD_ROWS, "relative")}>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {group.map((method, index) => (
                        <MethodRow key={method.id} method={method} to={editPath(method)} index={index} onDelete={onDelete} />
                      ))}
                    </AnimatePresence>
                  </ul>
                </CardSection>
              </m.div>
            )
          })}
        </AnimatePresence>
      </div>
    </>
  )
}

export { PaymentMethodList }
