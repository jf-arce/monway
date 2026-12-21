import type { MonthExpense } from "@/features/expenses/api/expenses"
import { EXPENSE_LIST } from "@/features/expenses/constants"
import { dayLabel } from "@/features/expenses/utils/months"

type ExpenseGroup = { day: string; expenses: MonthExpense[] }

// Una cuota de una compra de otro mes no tiene un día en este: va aparte
const isLaterInstallment = (expense: MonthExpense) => (expense.installment ?? 1) > 1

// La API ya los devuelve del más nuevo al más viejo
function groupByDay(expenses: readonly MonthExpense[]) {
  const installments: MonthExpense[] = []
  const days: ExpenseGroup[] = []
  for (const expense of expenses) {
    if (isLaterInstallment(expense)) {
      installments.push(expense)
      continue
    }
    const last = days.at(-1)
    if (last?.day === expense.spent_on) last.expenses.push(expense)
    else days.push({ day: expense.spent_on, expenses: [expense] })
  }
  return { days, installments }
}

// Los días y, al final, las cuotas de compras anteriores, cada grupo con su título
function dayGroups(expenses: readonly MonthExpense[]) {
  const { days, installments } = groupByDay(expenses)
  return [
    ...days.map((group) => ({ id: group.day, title: dayLabel(group.day), expenses: group.expenses })),
    ...(installments.length > 0
      ? [{ id: "installments", title: EXPENSE_LIST.installmentsGroup, expenses: installments }]
      : []),
  ]
}

export { dayGroups, groupByDay }
