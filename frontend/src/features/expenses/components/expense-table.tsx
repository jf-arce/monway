import type { ReactNode } from "react"
import { Link, useNavigate } from "react-router"
import { CategoryIcon } from "@/components/category-icon"
import type { CategoryOption } from "@/components/category-picker"
import { IconTile } from "@/components/reui/icon-tile"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { EXPENSE_LIST, EXPENSE_TABLE } from "@/features/expenses/constants"
import { dayGroups } from "@/features/expenses/utils/group-by-day"
import { formatAmount } from "@/lib/money"

type ExpenseTableProps = {
  expenses: readonly MonthExpense[]
  categories: readonly CategoryOption[]
  detailPath: (expense: MonthExpense) => string
  // Vacío en las filas que no se pueden cambiar
  renderActions: (expense: MonthExpense) => ReactNode
}

// En angosto, categoría y medio pasan debajo del concepto
const WIDE_ONLY = "hidden @2xl:table-cell"

type ExpenseRowProps = Pick<ExpenseTableProps, "detailPath" | "renderActions"> & {
  expense: MonthExpense
  category: CategoryOption | undefined
}

function Row({ expense, category, detailPath, renderActions }: ExpenseRowProps) {
  const navigate = useNavigate()
  const to = detailPath(expense)
  const extra = [
    expense.installment !== null &&
      expense.installments !== null &&
      EXPENSE_LIST.installment(expense.installment, expense.installments),
    expense.paid_by && EXPENSE_LIST.paidBy(expense.paid_by.name),
  ].filter(Boolean)
  const compact = [expense.note !== "" && category?.name, expense.payment_method?.name].filter(Boolean)

  return (
    <TableRow
      className="cursor-pointer hover:bg-primary/10"
      // Toda la fila abre el detalle; el enlace del concepto es el que se alcanza con el teclado
      onClick={(event) => {
        if (!event.defaultPrevented) void navigate(to)
      }}
    >
      <TableCell className="w-full max-w-0 pl-4 whitespace-normal">
        <span className="flex items-center gap-3">
          <IconTile>
            <CategoryIcon name={category?.icon} />
          </IconTile>
          <span className="flex min-w-0 flex-col">
            <Link to={to} className="truncate rounded-sm font-medium outline-none focus-visible:underline">
              {expense.note || category?.name}
            </Link>
            {compact.length > 0 && (
              <span className="truncate text-muted-foreground @2xl:hidden">{compact.join(" · ")}</span>
            )}
            {extra.length > 0 && <span className="truncate text-muted-foreground">{extra.join(" · ")}</span>}
          </span>
        </span>
      </TableCell>
      <TableCell className={WIDE_ONLY}>{category?.name}</TableCell>
      <TableCell className={`${WIDE_ONLY} text-muted-foreground`}>{expense.payment_method?.name}</TableCell>
      <TableCell className="text-right font-medium tabular-nums">
        {formatAmount(expense.month_cents, expense.currency)}
        {expense.currency === "USD" && (
          <span className="block text-xs font-normal text-muted-foreground">{formatAmount(expense.month_ars_cents)}</span>
        )}
      </TableCell>
      {/* Lo que pasa en las acciones, también en sus diálogos, no abre el detalle */}
      <TableCell className="h-16 pr-2 text-right" onClick={(event) => event.stopPropagation()}>
        {renderActions(expense)}
      </TableCell>
    </TableRow>
  )
}

// Una sola tabla, con una fila por día que dice su total
function ExpenseTable({ expenses, categories, detailPath, renderActions }: ExpenseTableProps) {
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
                detailPath={detailPath}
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
