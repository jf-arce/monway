import { Plus } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { IconTile } from "@/components/reui/icon-tile"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { IncomeKind, IncomeSource } from "@/features/income/api/income"
import { IncomeCard } from "@/features/income/components/income-card"
import { INCOME, KIND_DESCRIPTIONS, KIND_ICONS, KIND_LABELS, KINDS } from "@/features/income/constants"

type IncomeBoardProps = {
  incomes: IncomeSource[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // Los nombres de las cuentas llegan de afuera: una feature no importa de otra
  paymentMethodNames: ReadonlyMap<string, string>
  newPath: (kind?: IncomeKind) => string
  editPath: (income: IncomeSource) => string
  onDelete: (income: IncomeSource) => Promise<void>
  // Debajo de los tipos cuando todavía no hay ingresos
  emptyExtra?: ReactNode
}

function IncomeBoard({ incomes, isPending, isError, onRetry, paymentMethodNames, newPath, editPath, onDelete, emptyExtra }: IncomeBoardProps) {
  if (isPending) return <Skeleton className="h-48 rounded-xl" aria-busy />

  if (isError || !incomes) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{INCOME.loadFailed}</p>
        <Button variant="outline" onClick={onRetry}>
          {INCOME.retry}
        </Button>
      </div>
    )
  }

  return (
    <section aria-labelledby="income-sources-title" className="flex flex-col gap-4">
      <div className="flex min-h-(--input-button-height) flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="income-sources-title" className="flex items-baseline gap-2 text-base font-medium">
          {INCOME.sourcesTitle}
          {incomes.length > 0 && <span className="text-sm font-normal text-muted-foreground tabular-nums">{incomes.length}</span>}
        </h2>
        {incomes.length > 0 && (
          <Link to={newPath()} className={buttonVariants()}>
            <Plus aria-hidden />
            {INCOME.add}
          </Link>
        )}
      </div>

      {incomes.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {incomes.map((income) => (
            <IncomeCard
              key={income.id}
              income={income}
              to={editPath(income)}
              onDelete={onDelete}
              depositName={income.deposit_to_id ? paymentMethodNames.get(income.deposit_to_id) : undefined}
            />
          ))}
        </ul>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{INCOME.emptyHelp}</p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {KINDS.map((kind) => {
              const Icon = KIND_ICONS[kind]
              return (
                <li key={kind}>
                  <Link
                    to={newPath(kind)}
                    className="flex h-full min-h-11 items-start gap-3 rounded-xl border bg-card p-4 text-card-foreground outline-none transition-colors hover:border-primary/40 hover:bg-primary/10 focus-visible:border-ring"
                  >
                    <IconTile>
                      <Icon aria-hidden />
                    </IconTile>
                    <span className="flex flex-col gap-0.5">
                      <span className="font-medium">{KIND_LABELS[kind]}</span>
                      <span className="text-sm text-muted-foreground">{KIND_DESCRIPTIONS[kind]}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
          {emptyExtra}
        </>
      )}
    </section>
  )
}

export { IncomeBoard }
