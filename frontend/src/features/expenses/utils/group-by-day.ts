import type { MonthExpense } from "@/features/expenses/api/expenses"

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

export { groupByDay }
