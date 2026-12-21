import type { ReactNode } from "react"
import type { Expense } from "@/features/expenses/api/expenses"
import { EXPENSE_DETAIL, FX_SOURCE_LABELS, installmentsLabel } from "@/features/expenses/constants"
import { longDay } from "@/features/expenses/utils/months"
import { rateToText } from "@/features/expenses/utils/rates"
import { formatAmount, SYMBOLS } from "@/lib/money"

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right wrap-anywhere tabular-nums">{children}</dd>
    </div>
  )
}

function ExpenseDetail({ expense, categoryName }: { expense: Expense; categoryName: string | undefined }) {
  const { currency, amount_cents: cents, installments, fx_rate: rate, fx_source: source } = expense

  return (
    <dl className="flex flex-col divide-y text-sm">
      <Row label={EXPENSE_DETAIL.amount}>
        <span className="text-lg font-semibold">{formatAmount(cents, currency)}</span>
      </Row>
      {rate !== null && source !== null && (
        <>
          <Row label={EXPENSE_DETAIL.inPesos}>{formatAmount(expense.amount_ars_cents)}</Row>
          <Row label={EXPENSE_DETAIL.fxRate}>{`${SYMBOLS.ARS} ${rateToText(rate)} · ${FX_SOURCE_LABELS[source]}`}</Row>
        </>
      )}
      <Row label={EXPENSE_DETAIL.category}>{categoryName}</Row>
      <Row label={EXPENSE_DETAIL.date}>{longDay(expense.spent_on)}</Row>
      {expense.payment_method && <Row label={EXPENSE_DETAIL.paymentMethod}>{expense.payment_method.name}</Row>}
      {installments !== null && (
        <Row label={EXPENSE_DETAIL.installments}>
          {installmentsLabel(installments, formatAmount(Math.floor(cents / installments), currency))}
        </Row>
      )}
      {expense.paid_by && <Row label={EXPENSE_DETAIL.paidBy}>{expense.paid_by.name}</Row>}
      {expense.note !== "" && <Row label={EXPENSE_DETAIL.note}>{expense.note}</Row>}
      {expense.is_recurring_payment && <Row label={EXPENSE_DETAIL.recurring}>{EXPENSE_DETAIL.yes}</Row>}
      {expense.is_one_off && <Row label={EXPENSE_DETAIL.oneOff}>{EXPENSE_DETAIL.yes}</Row>}
    </dl>
  )
}

export { ExpenseDetail }
