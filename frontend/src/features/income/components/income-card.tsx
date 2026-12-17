import { Pencil, Trash2 } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { IconTile } from "@/components/reui/icon-tile"
import { Badge } from "@/components/reui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import type { IncomeSource } from "@/features/income/api/income"
import { DELETE_INCOME, INCOME, KIND_ICONS, KIND_LABELS } from "@/features/income/constants"
import { incomeTitle } from "@/features/income/utils/income-title"
import { formatDueDate } from "@/lib/format-due-date"
import { FREQUENCY_LABELS } from "@/lib/frequency"
import { formatAmount } from "@/lib/money"

type IncomeCardProps = {
  income: IncomeSource
  to: string
  // Nombre de la cuenta donde entra, o undefined si no eligió ninguna
  depositName: string | undefined
  onDelete: (income: IncomeSource) => Promise<void>
}

function IncomeCard({ income, to, depositName, onDelete }: IncomeCardProps) {
  const [confirming, setConfirming] = useState(false)
  const Icon = KIND_ICONS[income.kind]
  const title = incomeTitle(income)
  const average = income.amount_cents === null ? undefined : formatAmount(income.amount_cents, income.currency)
  const fixed = income.amount_kind === "fixed"

  return (
    <li className="flex items-start gap-4 rounded-xl border bg-card p-4 text-card-foreground">
      <IconTile>
        <Icon aria-hidden />
      </IconTile>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <span className="flex flex-col gap-0.5">
          <span className="truncate font-medium">{title}</span>
          <span className="text-sm text-muted-foreground">
            {income.next_due_on === null ? INCOME.irregular : INCOME.nextCollection(formatDueDate(income.next_due_on))}
          </span>
        </span>
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-2xl font-semibold tabular-nums">{fixed && average ? average : INCOME.variableAmount}</span>
          {!fixed && average && <span className="text-sm text-muted-foreground tabular-nums">{INCOME.average(average)}</span>}
        </span>
        <ul className="flex flex-wrap gap-2">
          {income.frequency !== "irregular" && (
            <li>
              <Badge variant="outline" size="xl" radius="full">
                {FREQUENCY_LABELS[income.frequency]}
              </Badge>
            </li>
          )}
          {income.has_bonus && (
            <li>
              <Badge variant="outline" size="xl" radius="full">
                {INCOME.withBonus}
              </Badge>
            </li>
          )}
          {depositName !== undefined && (
            <li>
              <Badge variant="outline" size="xl" radius="full">
                {INCOME.depositTo(depositName)}
              </Badge>
            </li>
          )}
        </ul>
      </div>
      <span className="flex shrink-0 gap-1">
        <Link to={to} aria-label={INCOME.edit(title)} className={buttonVariants({ variant: "ghost", size: "icon" })}>
          <Pencil aria-hidden />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          aria-label={INCOME.remove(title)}
          className="text-destructive hover:text-destructive"
          onClick={() => setConfirming(true)}
        >
          <Trash2 aria-hidden />
        </Button>
      </span>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={DELETE_INCOME.title}
        description={DELETE_INCOME.description(KIND_LABELS[income.kind])}
        confirmLabel={DELETE_INCOME.confirm}
        cancelLabel={DELETE_INCOME.cancel}
        onConfirm={() => onDelete(income)}
        errorMessage={() => DELETE_INCOME.failed}
      />
    </li>
  )
}

export { IncomeCard }
