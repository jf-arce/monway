import { Link } from "react-router"
import { IconTile } from "@/components/reui/icon-tile"
import type { IncomeSource } from "@/features/income/api/income"
import { INCOME, KIND_ICONS } from "@/features/income/constants"
import { incomeTitle } from "@/features/income/utils/income-title"
import { formatDueDate } from "@/lib/format-due-date"
import { FREQUENCY_LABELS } from "@/lib/frequency"
import { formatAmount } from "@/lib/money"

type IncomeCardProps = {
  income: IncomeSource
  to: string
  // Nombre de la cuenta donde entra, o undefined si no eligió ninguna
  depositName: string | undefined
}

function IncomeCard({ income, to, depositName }: IncomeCardProps) {
  const Icon = KIND_ICONS[income.kind]
  const title = incomeTitle(income)
  const average = income.amount_cents === null ? undefined : formatAmount(income.amount_cents, income.currency)
  const fixed = income.amount_kind === "fixed"
  const details = [
    income.frequency === "irregular" ? INCOME.irregular : FREQUENCY_LABELS[income.frequency],
    income.next_due_on === null ? undefined : INCOME.nextCollection(formatDueDate(income.next_due_on)),
  ].filter((part) => part !== undefined)

  return (
    <li>
      <Link
        to={to}
        aria-label={INCOME.edit(title)}
        className="flex min-h-11 items-center gap-4 rounded-xl border bg-card p-4 text-card-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring"
      >
        <IconTile>
          <Icon aria-hidden />
        </IconTile>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-medium">{title}</span>
          <span className="text-sm text-muted-foreground">{details.join(" · ")}</span>
          <span className="truncate text-sm text-muted-foreground">
            {[depositName === undefined ? undefined : INCOME.depositTo(depositName), income.has_bonus ? INCOME.withBonus : undefined]
              .filter((part) => part !== undefined)
              .join(" · ")}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end">
          <span className="text-lg font-semibold tabular-nums">
            {fixed && average ? average : INCOME.variableAmount}
          </span>
          {!fixed && average && <span className="text-sm text-muted-foreground tabular-nums">{INCOME.average(average)}</span>}
        </span>
      </Link>
    </li>
  )
}

export { IncomeCard }
