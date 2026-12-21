import type { ReactNode } from "react"
import { CategoryIcon } from "@/components/category-icon"
import type { CategoryOption } from "@/components/category-picker"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { EXPENSE_LIST, EXPENSE_TABLE, FX_SOURCE_LABELS } from "@/features/expenses/constants"
import { dayGroups } from "@/features/expenses/utils/group-by-day"
import { longDay } from "@/features/expenses/utils/months"
import { rateToText } from "@/features/expenses/utils/rates"
import { formatAmount, SYMBOLS } from "@/lib/money"

type ExpenseTableProps = {
  expenses: readonly MonthExpense[]
  categories: readonly CategoryOption[]
  // Vacío en las filas que no se pueden cambiar
  renderActions: (expense: MonthExpense) => ReactNode
}

// En angosto, categoría y medio pasan debajo del concepto
const WIDE_ONLY = "hidden @2xl:table-cell"

type ExpenseRowProps = Pick<ExpenseTableProps, "renderActions"> & {
  expense: MonthExpense
  category: CategoryOption | undefined
}

// La tabla es lo único que hay para ver un gasto: muestra todo, sin cortar la nota
function Row({ expense, category, renderActions }: ExpenseRowProps) {
  const { installment, installments, fx_rate: rate, fx_source: source } = expense
  const extra = [
    installment !== null && installments !== null && EXPENSE_LIST.installment(installment, installments),
    installment !== null && EXPENSE_TABLE.total(formatAmount(expense.amount_cents, expense.currency)),
    // En su grupo no hay día, así que la fila dice cuándo se compró
    (installment ?? 1) > 1 && EXPENSE_TABLE.bought(longDay(expense.spent_on)),
    expense.paid_by && EXPENSE_LIST.paidBy(expense.paid_by.name),
  ].filter(Boolean)
  const compact = [expense.note !== "" && category?.name, expense.payment_method?.name].filter(Boolean)

  const fx =
    rate !== null && source !== null
      ? EXPENSE_TABLE.fxRate(`${SYMBOLS.ARS} ${rateToText(rate)}`, FX_SOURCE_LABELS[source])
      : null

  return (
    <TableRow>
      <TableCell className="w-full max-w-0 pl-4 whitespace-normal">
        <span className="flex items-center gap-3">
          <IconTile>
            <CategoryIcon name={category?.icon} />
          </IconTile>
          <span className="flex min-w-0 flex-col">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium wrap-anywhere">
              {expense.note || category?.name}
              {expense.is_one_off && (
                <Badge variant="outline" size="lg" radius="full">
                  {EXPENSE_TABLE.oneOff}
                </Badge>
              )}
              {expense.is_recurring_payment && (
                <Badge variant="outline" size="lg" radius="full">
                  {EXPENSE_TABLE.recurring}
                </Badge>
              )}
            </span>
            {compact.length > 0 && <span className="text-muted-foreground @2xl:hidden">{compact.join(" · ")}</span>}
            {extra.length > 0 && <span className="text-muted-foreground">{extra.join(" · ")}</span>}
            {fx && <span className="text-muted-foreground @2xl:hidden">{fx}</span>}
          </span>
        </span>
      </TableCell>
      <TableCell className={WIDE_ONLY}>{category?.name}</TableCell>
      <TableCell className={`${WIDE_ONLY} text-muted-foreground`}>{expense.payment_method?.name}</TableCell>
      <TableCell className="text-right font-medium tabular-nums">
        {formatAmount(expense.month_cents, expense.currency)}
        {expense.currency === "USD" && (
          <span className="block text-xs font-normal text-muted-foreground">
            {formatAmount(expense.month_ars_cents)}
            {fx && <span className="hidden @2xl:block">{fx}</span>}
          </span>
        )}
      </TableCell>
      <TableCell className="h-16 pr-2 text-right">{renderActions(expense)}</TableCell>
    </TableRow>
  )
}

// Una sola tabla, con una fila por día que dice su total
function ExpenseTable({ expenses, categories, renderActions }: ExpenseTableProps) {
  const byId = new Map(categories.map((category) => [category.id, category]))

  return (
    <Card className="@container py-0 sm:py-0">
      <Table aria-label={EXPENSE_TABLE.caption}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-4">{EXPENSE_TABLE.concept}</TableHead>
            <TableHead className={WIDE_ONLY}>{EXPENSE_TABLE.category}</TableHead>
            <TableHead className={WIDE_ONLY}>{EXPENSE_TABLE.method}</TableHead>
            <TableHead className="text-right">{EXPENSE_TABLE.amount}</TableHead>
            <TableHead>
              <span className="sr-only">{EXPENSE_TABLE.actions}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        {dayGroups(expenses).map((group) => (
          <TableBody key={group.id} aria-label={group.title} className="border-b last:border-0">
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead scope="rowgroup" colSpan={5} className="px-4">
                <span className="flex items-center justify-between gap-4">
                  <span>{group.title}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatAmount(group.expenses.reduce((total, expense) => total + expense.month_ars_cents, 0))}
                  </span>
                </span>
              </TableHead>
            </TableRow>
            {group.expenses.map((expense) => (
              <Row
                key={expense.id}
                expense={expense}
                category={byId.get(expense.category_id)}
                renderActions={renderActions}
              />
            ))}
          </TableBody>
        ))}
      </Table>
    </Card>
  )
}

export { ExpenseTable }
