import type { ReactNode } from "react"
import { CategoryIcon } from "@/components/category-icon"
import { ExpenseImage } from "@/components/expense-image"
import type { CategoryOption } from "@/components/category-picker"
import { ListRow } from "@/components/list-row"
import { Badge } from "@/components/reui/badge"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { EXPENSE_ROW } from "@/features/expenses/constants"
import { expenseExtras } from "@/features/expenses/utils/expense-extras"
import { formatAmount } from "@/lib/money"

type ExpenseRowProps = {
  expense: MonthExpense
  category: CategoryOption | undefined
  // El ícono del medio de pago llega armado: una feature no importa de otra
  methodIcon?: ReactNode
  // Vacío en los gastos que no se pueden cambiar
  menu: ReactNode
  as?: "li" | "div"
}

// Concepto, "Categoría · Medio" debajo y el monto a la derecha; lo demás va en el menú
function ExpenseRow({ expense, category, methodIcon, menu, as }: ExpenseRowProps) {
  const { extra, fx } = expenseExtras(expense)
  const method = expense.payment_method

  return (
    <ListRow
      as={as}
      icon={<ExpenseImage url={expense.image_url} fallback={<CategoryIcon name={category?.icon} />} />}
      title={expense.note || category?.name}
      badges={
        (expense.is_one_off || expense.is_recurring_payment) && (
          <>
            {expense.is_one_off && (
              <Badge variant="outline" size="lg" radius="full">
                {EXPENSE_ROW.oneOff}
              </Badge>
            )}
            {expense.is_recurring_payment && (
              <Badge variant="outline" size="lg" radius="full">
                {EXPENSE_ROW.recurring}
              </Badge>
            )}
          </>
        )
      }
      lead={
        (expense.note !== "" || method) && (
          <>
            {expense.note !== "" && <span className="max-w-1/2 shrink-0 truncate">{category?.name}</span>}
            {expense.note !== "" && method && <span aria-hidden>·</span>}
            {method && (
              <span className="flex min-w-0 items-center gap-1.5">
                {methodIcon}
                <span className="truncate">{method.name}</span>
              </span>
            )}
          </>
        )
      }
      details={[...extra, fx ?? ""].filter((text) => text !== "")}
      amount={formatAmount(expense.month_cents, expense.currency)}
      amountDetail={expense.currency === "USD" && formatAmount(expense.month_ars_cents)}
      menu={menu}
    />
  )
}

export { ExpenseRow }
